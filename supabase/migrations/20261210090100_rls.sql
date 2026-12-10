-- =============================================================================
-- SIM Surat — RLS, hak akses kolom, dan storage
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Aktifkan RLS di semua tabel (tanpa policy = akses ditolak)
-- ---------------------------------------------------------------------------
alter table public.profiles   enable row level security;
alter table public.surat      enable row level security;
alter table public.pengaturan enable row level security;
alter table public.penomoran  enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
--   - semua user login boleh melihat (perlu untuk menampilkan nama pembuat)
--   - user hanya boleh mengubah profilnya sendiri
--   - kolom "role" TIDAK bisa diubah dari klien (cegah naik hak akses)
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Profil hanya dibuat oleh trigger handle_new_user() (SECURITY DEFINER)
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nama, nip, jabatan) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- surat
--   - semua user login boleh membaca
--   - INSERT hanya lewat RPC buat_surat() -> nomor tidak bisa dipalsukan
--   - UPDATE/DELETE hanya milik sendiri, atau admin
-- ---------------------------------------------------------------------------
drop policy if exists surat_select on public.surat;
create policy surat_select on public.surat
  for select to authenticated
  using (true);

drop policy if exists surat_update on public.surat;
create policy surat_update on public.surat
  for update to authenticated
  using (created_by = auth.uid() or public.is_admin())
  with check (created_by = auth.uid() or public.is_admin());

drop policy if exists surat_delete on public.surat;
create policy surat_delete on public.surat
  for delete to authenticated
  using (created_by = auth.uid() or public.is_admin());

revoke insert, update, delete on public.surat from anon, authenticated;
grant select on public.surat to authenticated;
-- Nomor surat, nomor urut, tahun, dan created_by sengaja tidak bisa diubah
grant update (tanggal, tujuan, perihal, isi, penandatangan, status,
              lampiran_path, lampiran_nama, updated_at)
  on public.surat to authenticated;
grant delete on public.surat to authenticated;

-- ---------------------------------------------------------------------------
-- pengaturan
--   - semua user login boleh membaca (untuk kop surat)
--   - hanya admin boleh mengubah
-- ---------------------------------------------------------------------------
drop policy if exists pengaturan_select on public.pengaturan;
create policy pengaturan_select on public.pengaturan
  for select to authenticated
  using (true);

drop policy if exists pengaturan_update_admin on public.pengaturan;
create policy pengaturan_update_admin on public.pengaturan
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke insert, update, delete on public.pengaturan from anon, authenticated;
grant select on public.pengaturan to authenticated;
grant update (nama_instansi, kode_surat, alamat, kota, penandatangan_default)
  on public.pengaturan to authenticated;

-- ---------------------------------------------------------------------------
-- penomoran: tidak ada akses langsung sama sekali
-- ---------------------------------------------------------------------------
revoke all on public.penomoran from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Hak eksekusi fungsi
-- Default PostgreSQL memberi EXECUTE ke PUBLIC, jadi harus dicabut eksplisit.
-- ---------------------------------------------------------------------------
revoke all on function public.buat_surat(text, text, text, text, date, text, text) from public, anon;
revoke all on function public.peek_nomor_surat(integer) from public, anon;
revoke all on function public.statistik_surat() from public, anon;
revoke all on function public.is_admin() from public, anon;

grant execute on function public.buat_surat(text, text, text, text, date, text, text) to authenticated;
grant execute on function public.peek_nomor_surat(integer) to authenticated;
grant execute on function public.statistik_surat() to authenticated;
-- is_admin() dipanggil di dalam policy, jadi user yang login tetap butuh EXECUTE
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: bucket privat untuk lampiran surat
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'surat-lampiran',
  'surat-lampiran',
  false,
  5242880, -- 5 MB
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

drop policy if exists lampiran_select on storage.objects;
create policy lampiran_select on storage.objects
  for select to authenticated
  using (bucket_id = 'surat-lampiran');

drop policy if exists lampiran_insert on storage.objects;
create policy lampiran_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'surat-lampiran'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists lampiran_update on storage.objects;
create policy lampiran_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'surat-lampiran'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists lampiran_delete on storage.objects;
create policy lampiran_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'surat-lampiran'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
