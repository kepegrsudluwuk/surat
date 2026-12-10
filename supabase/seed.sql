-- =============================================================================
-- Seed data untuk uji coba.
--
-- CARA PALING AMAN: buat user lewat Dashboard Supabase
--   Authentication -> Users -> Add user
--   Email    : admin@simsurat.id
--   Password : (pilih sendiri, minimal 12 karakter)
--   User Metadata (JSON): {"nama": "Administrator", "role": "admin"}
--
-- Blok di bawah ini adalah alternatif agar bisa langsung jalan dari SQL Editor.
-- Ganti password sebelum dipakai di luar uji coba.
-- =============================================================================

-- Identitas instansi untuk kop surat dan kode nomor.
update public.pengaturan
   set nama_instansi         = 'Pemerintah Kabupaten Contoh',
       kode_surat            = 'SIM',
       alamat               = 'Jl. Merdeka No. 1, Kecamatan Contoh',
       kota                 = 'Contoh',
       penandatangan_default = 'Nama Pejabat, S.Kom.'
 where id;

-- ---------------------------------------------------------------------------
-- Akun admin uji coba
-- ---------------------------------------------------------------------------
do $$
declare
  v_email    text := 'admin@simsurat.id';
  v_password text := 'Admin#12345';
  v_id       uuid;
begin
  select id into v_id from auth.users where email = v_email;

  if v_id is not null then
    raise notice 'User % sudah ada, seed dilewati. Reset password lewat Dashboard.', v_email;
    return;
  end if;

  v_id := gen_random_uuid();

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, crypt(v_password, gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"nama":"Administrator","role":"admin"}'::jsonb,
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email),
    'email', now(), now(), now()
  );

  raise notice 'Akun uji coba dibuat: % / %', v_email, v_password;
end $$;

-- ---------------------------------------------------------------------------
-- Satu surat contoh (dibuat langsung, bukan lewat RPC, hanya untuk seed)
-- ---------------------------------------------------------------------------
do $$
declare
  v_uid uuid;
begin
  select id into v_uid from public.profiles where role = 'admin' limit 1;
  if v_uid is null then
    raise notice 'Profil admin belum ada, surat contoh dilewati.';
    return;
  end if;

  if exists (select 1 from public.surat) then
    raise notice 'Tabel surat sudah berisi data, contoh dilewati.';
    return;
  end if;

  insert into public.penomoran (tahun, urutan)
  values (extract(year from current_date)::integer, 1)
  on conflict (tahun) do update set urutan = 1;

  insert into public.surat (
    nomor_urut, nomor_surat, tahun, tanggal, tujuan, perihal, isi,
    penandatangan, status, created_by
  ) values (
    1,
    '001/SIM/' || public.bulan_romawi(extract(month from current_date)::integer) || '/' || extract(year from current_date)::integer,
    extract(year from current_date)::integer,
    current_date,
    'Kepala Dinas Pendidikan Kabupaten Contoh',
    'Undangan Rapat Koordinasi Tata Naskah Dinas',
    'Dengan hormat, sehubungan dengan penataan tata naskah dinas, kami mengundang Saudara untuk hadir pada rapat koordinasi yang akan dilaksanakan pada hari Senin pekan depan.',
    'Nama Pejabat, S.Kom.',
    'draft',
    v_uid
  );
end $$;
