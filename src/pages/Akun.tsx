import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Field } from '../components/Field'
import { useToast } from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import { usePengaturan } from '../hooks/usePengaturan'
import { pesanError } from '../lib/errors'
import { supabase } from '../lib/supabase'

export default function Akun() {
  const { session, profile, refreshProfile } = useAuth()
  const { pengaturan, setPengaturan } = usePengaturan()
  const kirimToast = useToast()

  const [nama, setNama] = useState('')
  const [nip, setNip] = useState('')
  const [jabatan, setJabatan] = useState('')
  const [simpanProfil, setSimpanProfil] = useState(false)
  const [galatProfil, setGalatProfil] = useState<string | null>(null)

  const [namaInstansi, setNamaInstansi] = useState('')
  const [kodeSurat, setKodeSurat] = useState('')
  const [alamat, setAlamat] = useState('')
  const [kota, setKota] = useState('')
  const [ttdDefault, setTtdDefault] = useState('')
  const [simpanInstansi, setSimpanInstansi] = useState(false)
  const [galatInstansi, setGalatInstansi] = useState<string | null>(null)

  useEffect(() => {
    setNama(profile?.nama ?? '')
    setNip(profile?.nip ?? '')
    setJabatan(profile?.jabatan ?? '')
  }, [profile])

  useEffect(() => {
    setNamaInstansi(pengaturan.nama_instansi)
    setKodeSurat(pengaturan.kode_surat)
    setAlamat(pengaturan.alamat)
    setKota(pengaturan.kota)
    setTtdDefault(pengaturan.penandatangan_default)
  }, [pengaturan])

  async function simpanDataProfil(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session) return
    setSimpanProfil(true)
    setGalatProfil(null)

    const { error } = await supabase
      .from('profiles')
      .update({
        nama: nama.trim(),
        nip: nip.trim() || null,
        jabatan: jabatan.trim() || null,
      })
      .eq('id', session.user.id)

    setSimpanProfil(false)

    if (error) {
      setGalatProfil(pesanError(error))
      return
    }

    await refreshProfile()
    kirimToast('Profil diperbarui.')
  }

  async function simpanDataInstansi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSimpanInstansi(true)
    setGalatInstansi(null)

    const nilai = {
      nama_instansi: namaInstansi.trim(),
      kode_surat: kodeSurat.trim().toUpperCase(),
      alamat: alamat.trim(),
      kota: kota.trim(),
      penandatangan_default: ttdDefault.trim(),
    }

    const { error } = await supabase.from('pengaturan').update(nilai).eq('id', true)

    setSimpanInstansi(false)

    if (error) {
      setGalatInstansi(pesanError(error))
      return
    }

    setPengaturan({ ...pengaturan, ...nilai })
    kirimToast('Identitas instansi disimpan. Berlaku untuk surat berikutnya.')
  }

  const admin = profile?.role === 'admin'

  return (
    <div className="halaman">
      <header className="topbar">
        <div>
          <h1 className="judul-halaman">Akun & pengaturan</h1>
          <p className="topbar__meta">{session?.user.email}</p>
        </div>
      </header>

      <div className="konten">
        <div className="belah">
          <form className="formulir" onSubmit={simpanDataProfil} noValidate>
            <h2 className="sub-judul">Profil Anda</h2>
            <p className="formulir__catatan">
              Nama ini tampil sebagai pencatat surat. Peran akun hanya bisa diubah
              administrator lewat database.
            </p>

            <Field label="Nama lengkap" htmlFor="nama" wajib>
              <input
                id="nama"
                className="input"
                type="text"
                maxLength={120}
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />
            </Field>

            <div className="formulir__baris">
              <Field label="NIP" htmlFor="nip" hint="Boleh dikosongkan.">
                <input
                  id="nip"
                  className="input"
                  type="text"
                  maxLength={30}
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                />
              </Field>

              <Field label="Jabatan" htmlFor="jabatan">
                <input
                  id="jabatan"
                  className="input"
                  type="text"
                  maxLength={120}
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Peran" htmlFor="peran">
              <input
                id="peran"
                className="input"
                type="text"
                value={admin ? 'Administrator' : 'Staf'}
                readOnly
                disabled
              />
            </Field>

            {galatProfil ? (
              <p className="pesan-galat" role="alert">
                {galatProfil}
              </p>
            ) : null}

            <div className="formulir__aksi">
              <button type="submit" className="btn" disabled={simpanProfil}>
                {simpanProfil ? 'Menyimpan…' : 'Simpan profil'}
              </button>
            </div>
          </form>

          <div>
            {admin ? (
              <form className="formulir" onSubmit={simpanDataInstansi} noValidate>
                <h2 className="sub-judul">Identitas instansi</h2>
                <p className="formulir__catatan">
                  Dipakai untuk kop surat dan kode pada nomor surat. Perubahan berlaku untuk
                  surat yang dibuat setelahnya.
                </p>

                <Field label="Nama instansi" htmlFor="nama-instansi" wajib>
                  <input
                    id="nama-instansi"
                    className="input"
                    type="text"
                    maxLength={120}
                    value={namaInstansi}
                    onChange={(e) => setNamaInstansi(e.target.value)}
                    required
                  />
                </Field>

                <div className="formulir__baris">
                  <Field
                    label="Kode surat"
                    htmlFor="kode-surat"
                    hint="Muncul di tengah nomor, contoh 001/SIM/XII/2026."
                  >
                    <input
                      id="kode-surat"
                      className="input"
                      type="text"
                      maxLength={12}
                      value={kodeSurat}
                      onChange={(e) => setKodeSurat(e.target.value)}
                    />
                  </Field>

                  <Field label="Kota" htmlFor="kota" hint="Dipakai sebelum tanggal tanda tangan.">
                    <input
                      id="kota"
                      className="input"
                      type="text"
                      maxLength={60}
                      value={kota}
                      onChange={(e) => setKota(e.target.value)}
                    />
                  </Field>
                </div>

                <Field label="Alamat" htmlFor="alamat">
                  <input
                    id="alamat"
                    className="input"
                    type="text"
                    maxLength={200}
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                  />
                </Field>

                <Field
                  label="Penandatangan bawaan"
                  htmlFor="ttd-default"
                  hint="Otomatis terisi di formulir surat baru."
                >
                  <input
                    id="ttd-default"
                    className="input"
                    type="text"
                    maxLength={120}
                    value={ttdDefault}
                    onChange={(e) => setTtdDefault(e.target.value)}
                  />
                </Field>

                {galatInstansi ? (
                  <p className="pesan-galat" role="alert">
                    {galatInstansi}
                  </p>
                ) : null}

                <div className="formulir__aksi">
                  <button type="submit" className="btn" disabled={simpanInstansi}>
                    {simpanInstansi ? 'Menyimpan…' : 'Simpan identitas'}
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
