import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Field } from '../components/Field'
import { SlipSurat } from '../components/SlipSurat'
import { useToast } from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import { usePengaturan } from '../hooks/usePengaturan'
import { pesanError } from '../lib/errors'
import { hariIniISO, nomorPratinjau } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Surat } from '../lib/types'

const MAKS_BYTE = 5 * 1024 * 1024
const TIPE_DIIZINKAN = ['application/pdf', 'image/jpeg', 'image/png']

function idAcak(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export default function SuratBaru() {
  const { session } = useAuth()
  const { pengaturan } = usePengaturan()
  const kirimToast = useToast()
  const navigate = useNavigate()

  const [tanggal, setTanggal] = useState(hariIniISO())
  const [tujuan, setTujuan] = useState('')
  const [perihal, setPerihal] = useState('')
  const [isi, setIsi] = useState('')
  const [penandatangan, setPenandatangan] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [urut, setUrut] = useState(1)
  const [kendala, setKendala] = useState<string | null>(null)
  const [proses, setProses] = useState(false)

  // Penandatangan mengikuti pengaturan instansi sampai pengguna mengubahnya sendiri
  useEffect(() => {
    setPenandatangan((nilai) => nilai || pengaturan.penandatangan_default)
  }, [pengaturan.penandatangan_default])

  // Pratinjau nomor: hanya membaca, tidak memakai nomor
  useEffect(() => {
    let aktif = true
    const tahun = Number(tanggal.slice(0, 4)) || new Date().getFullYear()
    supabase
      .rpc('peek_nomor_surat', { p_tahun: tahun })
      .then(({ data, error }) => {
        if (!aktif || error) return
        if (typeof data === 'number') setUrut(data)
      })
    return () => {
      aktif = false
    }
  }, [tanggal])

  function pilihFile(event: ChangeEvent<HTMLInputElement>) {
    const berkas = event.target.files?.[0] ?? null
    if (!berkas) {
      setFile(null)
      return
    }
    if (!TIPE_DIIZINKAN.includes(berkas.type)) {
      kirimToast('Lampiran harus PDF, JPG, atau PNG.', 'error')
      event.target.value = ''
      return
    }
    if (berkas.size > MAKS_BYTE) {
      kirimToast('Ukuran lampiran maksimal 5 MB.', 'error')
      event.target.value = ''
      return
    }
    setFile(berkas)
  }

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session) return

    setProses(true)
    setKendala(null)
    let pathTerunggah: string | null = null

    try {
      if (file) {
        const ekstensi = (file.name.split('.').pop() ?? 'pdf').toLowerCase()
        pathTerunggah = `${session.user.id}/${idAcak()}.${ekstensi}`
        const { error: galatUnggah } = await supabase.storage
          .from('surat-lampiran')
          .upload(pathTerunggah, file, {
            contentType: file.type,
            cacheControl: '3600',
            upsert: false,
          })
        if (galatUnggah) throw galatUnggah
      }

      const { data, error } = await supabase.rpc('buat_surat', {
        p_tujuan: tujuan.trim(),
        p_perihal: perihal.trim(),
        p_isi: isi.trim(),
        p_penandatangan: penandatangan.trim(),
        p_tanggal: tanggal,
        p_lampiran_path: pathTerunggah,
        p_lampiran_nama: file ? file.name : null,
      })

      if (error) throw error

      const surat = data as Surat
      kirimToast(`Surat ${surat.nomor_surat} tersimpan sebagai draft.`)
      navigate(`/surat/${surat.id}`)
    } catch (err) {
      // Jangan tinggalkan file yatim di storage bila penyimpanan gagal
      if (pathTerunggah) {
        await supabase.storage.from('surat-lampiran').remove([pathTerunggah])
      }
      setKendala(pesanError(err))
    } finally {
      setProses(false)
    }
  }

  return (
    <div className="halaman">
      <header className="topbar">
        <div>
          <h1 className="judul-halaman">Surat baru</h1>
          <p className="topbar__meta">
            Nomor surat diterbitkan saat Anda menyimpan, bukan saat halaman ini dibuka.
          </p>
        </div>
      </header>

      <div className="konten">
        <div className="belah">
          <form className="formulir" onSubmit={simpan} noValidate>
            <div className="formulir__baris">
              <Field label="Tanggal surat" htmlFor="tanggal" wajib>
                <input
                  id="tanggal"
                  className="input"
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  required
                />
              </Field>

              <Field
                label="Penandatangan"
                htmlFor="penandatangan"
                hint="Nama dan gelar pejabat yang menandatangani."
              >
                <input
                  id="penandatangan"
                  className="input"
                  type="text"
                  maxLength={120}
                  value={penandatangan}
                  onChange={(e) => setPenandatangan(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Tujuan" htmlFor="tujuan" wajib hint="Instansi atau pejabat penerima surat.">
              <input
                id="tujuan"
                className="input"
                type="text"
                maxLength={200}
                value={tujuan}
                onChange={(e) => setTujuan(e.target.value)}
                required
              />
            </Field>

            <Field label="Perihal" htmlFor="perihal" wajib hint="Ringkasan isi surat, maksimal 200 karakter.">
              <input
                id="perihal"
                className="input"
                type="text"
                maxLength={200}
                value={perihal}
                onChange={(e) => setPerihal(e.target.value)}
                required
              />
            </Field>

            <Field label="Isi surat" htmlFor="isi" hint="Boleh dikosongkan bila surat hanya dicatat untuk arsip.">
              <textarea
                id="isi"
                className="textarea"
                rows={7}
                maxLength={5000}
                value={isi}
                onChange={(e) => setIsi(e.target.value)}
              />
            </Field>

            <Field
              label="Lampiran"
              htmlFor="lampiran"
              hint="PDF, JPG, atau PNG. Maksimal 5 MB."
            >
              <input
                id="lampiran"
                className="input input--file"
                type="file"
                accept=".pdf,image/jpeg,image/png"
                onChange={pilihFile}
              />
            </Field>

            {kendala ? (
              <p className="pesan-galat" role="alert">
                {kendala}
              </p>
            ) : null}

            <div className="formulir__aksi">
              <button type="submit" className="btn" disabled={proses}>
                {proses ? 'Menyimpan…' : 'Simpan surat'}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => navigate('/surat')}
                disabled={proses}
              >
                Batal
              </button>
            </div>
          </form>

          <aside className="pratinjau">
            <SlipSurat
              nomor={nomorPratinjau(urut, pengaturan.kode_surat, tanggal)}
              tanggal={tanggal}
              tujuan={tujuan}
              perihal={perihal}
              penandatangan={penandatangan}
              status="draft"
              kosong={!tujuan && !perihal}
            />
            <p className="pratinjau__catatan">
              Nomor di atas masih perkiraan. Bila orang lain menyimpan surat lebih dulu,
              nomor Anda bisa bergeser satu angka.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}
