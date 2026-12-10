-- =============================================================================
-- SIM Surat — skema inti (satu jenis surat: Surat Keluar)
-- Jalankan lewat: supabase db push, atau tempel di SQL Editor Supabase.
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- ENUM status
-- ---------------------------------------------------------------------------
do $$
begin
  create type public.surat_status as enum ('draft', 'terkirim');
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Pengaturan instansi (baris tunggal, dipakai untuk kop & kode nomor surat)
-- ---------------------------------------------------------------------------
create table if not exists public.pengaturan (
  id                   boolean primary key default true check (id),
  nama_instansi        text not null default 'Nama Instansi',
  kode_surat           text not null default 'SIM',
  alamat               text not null default '',
  kota                 text not null default '',
  penandatangan_default text not null default '',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

insert into public.pengaturan (id) values (true) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Profil pegawai (1:1 dengan auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nama       text not null,
  nip        text,
  jabatan    text,
  role       text not null default 'staf' check (role in ('admin', 'staf')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Penomoran surat: satu baris per tahun, dinaikkan secara atomik
-- (jangan pernah pakai "SELECT max(...) + 1" — bisa menghasilkan nomor kembar)
-- ---------------------------------------------------------------------------
create table if not exists public.penomoran (
  tahun  integer primary key check (tahun between 2000 and 2100),
  urutan integer not null default 0
);

-- ---------------------------------------------------------------------------
-- Surat keluar
-- ---------------------------------------------------------------------------
create table if not exists public.surat (
  id             uuid primary key default gen_random_uuid(),
  nomor_urut     integer not null,
  nomor_surat    text not null,
  tahun          integer not null,
  tanggal        date not null default current_date,
  tujuan         text not null,
  perihal        text not null,
  isi            text not null default '',
  penandatangan  text not null default '',
  status         public.surat_status not null default 'draft',
  lampiran_path  text,
  lampiran_nama  text,
  created_by     uuid not null references public.profiles (id) on delete restrict default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint surat_nomor_unik unique (tahun, nomor_urut)
);

create index if not exists surat_created_at_idx on public.surat (created_at desc);
create index if not exists surat_status_idx on public.surat (status);
create index if not exists surat_tujuan_idx on public.surat (lower(tujuan));

-- ---------------------------------------------------------------------------
-- Trigger: updated_at
-- SECURITY DEFINER dipakai agar user tanpa hak UPDATE pada kolom updated_at
-- tetap bisa memicu perubahan timestamp.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_surat_updated_at on public.surat;
create trigger trg_surat_updated_at
  before update on public.surat
  for each row execute function public.set_updated_at();

drop trigger if exists trg_pengaturan_updated_at on public.pengaturan;
create trigger trg_pengaturan_updated_at
  before update on public.pengaturan
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Trigger: buat profil otomatis saat user baru dibuat
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, role)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'nama'), ''),
      split_part(coalesce(new.email, 'pengguna'), '@', 1)
    ),
    case when new.raw_user_meta_data ->> 'role' = 'admin' then 'admin' else 'staf' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Helper: bulan dalam angka romawi (format nomor surat dinas)
-- ---------------------------------------------------------------------------
create or replace function public.bulan_romawi(p_bulan integer)
returns text
language sql
immutable
as $$
  select (array['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'])
         [greatest(1, least(12, coalesce(p_bulan, 1)))];
$$;

-- ---------------------------------------------------------------------------
-- Helper: apakah user saat ini admin
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Cek nomor berikutnya TANPA memakainya (untuk pratinjau di form).
-- Nomor baru benar-benar dipakai di dalam buat_surat().
-- ---------------------------------------------------------------------------
create or replace function public.peek_nomor_surat(p_tahun integer default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tahun integer := coalesce(p_tahun, extract(year from current_date)::integer);
  v_urutan integer;
begin
  if auth.uid() is null then
    raise exception 'Sesi tidak valid. Silakan login ulang.';
  end if;

  select urutan into v_urutan from public.penomoran where tahun = v_tahun;
  return coalesce(v_urutan, 0) + 1;
end $$;

-- ---------------------------------------------------------------------------
-- Buat surat + ambil nomor secara atomik dalam satu transaksi.
-- Klien tidak boleh INSERT langsung ke public.surat (lihat 0002_rls.sql).
-- ---------------------------------------------------------------------------
create or replace function public.buat_surat(
  p_tujuan            text,
  p_perihal           text,
  p_isi               text default '',
  p_penandatangan     text default '',
  p_tanggal           date default current_date,
  p_lampiran_path     text default null,
  p_lampiran_nama     text default null
)
returns public.surat
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_tanggal date := coalesce(p_tanggal, current_date);
  v_tahun  integer := extract(year from v_tanggal)::integer;
  v_urut   integer;
  v_kode   text;
  v_nomor  text;
  v_ttd    text;
  v_row    public.surat;
begin
  if v_uid is null then
    raise exception 'Sesi tidak valid. Silakan login ulang.';
  end if;

  if length(btrim(coalesce(p_tujuan, ''))) = 0 then
    raise exception 'Tujuan surat wajib diisi.';
  end if;

  if length(btrim(coalesce(p_perihal, ''))) = 0 then
    raise exception 'Perihal surat wajib diisi.';
  end if;

  if length(p_tujuan) > 200 or length(p_perihal) > 200 then
    raise exception 'Tujuan dan perihal maksimal 200 karakter.';
  end if;

  -- Naikkan counter secara atomik (UPSERT + RETURNING, aman untuk konkurensi)
  insert into public.penomoran (tahun, urutan)
  values (v_tahun, 1)
  on conflict (tahun) do update
    set urutan = public.penomoran.urutan + 1
  returning urutan into v_urut;

  select kode_surat, penandatangan_default
    into v_kode, v_ttd
    from public.pengaturan
   where id;

  v_nomor := lpad(v_urut::text, 3, '0')
             || '/' || coalesce(nullif(btrim(v_kode), ''), 'SIM')
             || '/' || public.bulan_romawi(extract(month from v_tanggal)::integer)
             || '/' || v_tahun;

  insert into public.surat (
    nomor_urut, nomor_surat, tahun, tanggal, tujuan, perihal, isi,
    penandatangan, lampiran_path, lampiran_nama, created_by
  ) values (
    v_urut, v_nomor, v_tahun, v_tanggal,
    btrim(p_tujuan), btrim(p_perihal), coalesce(p_isi, ''),
    coalesce(nullif(btrim(p_penandatangan), ''), coalesce(v_ttd, '')),
    p_lampiran_path, p_lampiran_nama, v_uid
  )
  returning * into v_row;

  return v_row;
end $$;

-- ---------------------------------------------------------------------------
-- Statistik ringkas untuk dashboard
-- ---------------------------------------------------------------------------
create or replace function public.statistik_surat()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'total',    count(*),
    'draft',    count(*) filter (where status = 'draft'),
    'terkirim', count(*) filter (where status = 'terkirim'),
    'tahun_ini', count(*) filter (where tahun = extract(year from current_date)::integer)
  )
  from public.surat;
$$;
