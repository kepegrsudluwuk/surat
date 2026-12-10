import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { StatusPill } from '../components/StatusPill'
import { useToast } from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import { usePengaturan } from '../hooks/usePengaturan'
import { pesanError } from '../lib/errors'
import { tanggalPanjang } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Surat, SuratStatus } from '../lib/types'

type Keadaan = 'memuat' | 'siap' | 'hilang'

export default function SuratDetail() {
  const { id } = useParams<{ id: string }>()
  const { profile } = useAuth()
  const { pengaturan } = usePengaturan()
  const kirimToast = useToast()
  const navigate = useNavigate()

  const [surat, setSurat] = useState<Surat | null>(null)
  const [pembuat, setPembuat] = useState<string | null>(null)
  const [keadaan, setKeadaan] = useState<Keadaan>('memuat')
  const [galat, setGalat] = useState<string | null>(null)
  const [proses, setProses] = useState(false)

  const muat = useCallback(async () => {
    if (!id) return
    setKeadaan('memuat')
    const { data, error } = await supabase
      .from('surat')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (error || !data) {
      setKeadaan('hilang')
      return
    }

    const baris = data as Surat
    setSurat(baris)
    setKeadaan('siap')

    const { data: profil } = await supabase
      .from('profiles')
      .select('nama')
      .eq('id', baris.created_by)
      .maybeSingle()
    setPembuat((profil as { nama?: string } | null)?.nama ?? null)
  }, [id])

  useEffect(() => {
    void muat()
  }, [muat])

  async function ubahStatus(baru: SuratStatus) {
    if (!surat) return
    setProses(true)
    setGalat(null)
    const { error } = await supabase.from('surat').update({ status: baru }).eq('id', surat.id)
    setProses(false)

    if (error) {
      setGalat(pesanError(error))
      return
    }

    setSurat({ ...surat, status: baru })
    kirimToast(baru === 'terkirim' ? 'Surat ditandai terkirim.' : 'Surat dikembalikan ke draft.')
  }

  async function hapus() {
    if (!surat) return
    const yakin = window.confirm(
      `Hapus surat ${surat.nomor_surat}? Nomor ini tidak akan dipakai ulang.`,
    )
    if (!yakin) return

    setProses(true)
    setGalat(null)

    if (surat.lampiran_path) {
      await supabase.storage.from('surat-lampiran').remove([surat.lampiran_path])
    }

    const { error } = await supabase.from('surat').delete().eq('id', surat.id)
    setProses(false)

    if (error) {
      setGalat(pesanError(error))
      return
    }

    kirimToast('Surat dihapus.')
    navigate('/surat', { replace: true })
  }

  async function bukaLampiran() {
    if (!surat?.lampiran_path) return
    const { data, error } = await supabase.storage
      .from('surat-lampiran')
      .createSignedUrl(surat.lampiran_path, 120)

    if (error || !data) {
      kirimToast(pesanError(error), 'error')
      return
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  if (keadaan === 'memuat') {
    return (
      <div className="halaman">
        <div className="konten">
          <p className="keadaan">Memuat surat…</p>
        </div>
      </div>
    )
  }

  if (keadaan === 'hilang' || !surat) {
    return (
      <div className="halaman">
        <div className="konten">
          <div className="kosong">
            <p className="kosong__judul">Surat tidak ditemukan</p>
            <p className="kosong__teks">
              Surat ini mungkin sudah dihapus, atau tautannya tidak lagi berlaku.
            </p>
            <Link to="/surat" className="btn">
              Kembali ke daftar
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const bisaUbah = profile?.role === 'admin' || surat.created_by === profile?.id

  return (
    <div className="halaman">
      <header className="topbar topbar--cetak">
        <div>
          <Link to="/surat" className="remah">
            Daftar surat
          </Link>
          <h1 className="judul-halaman">{surat.nomor_surat}</h1>
        </div>
        <div className="topbar__aksi">
          {bisaUbah && surat.status === 'draft' ? (
            <button
              type="button"
              className="btn"
              onClick={() => ubahStatus('terkirim')}
              disabled={proses}
            >
              Tandai terkirim
            </button>
          ) : null}
          {bisaUbah && surat.status === 'terkirim' ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => ubahStatus('draft')}
              disabled={proses}
            >
              Kembalikan ke draft
            </button>
          ) : null}
          <button type="button" className="btn btn--ghost" onClick={() => window.print()}>
            Cetak
          </button>
        </div>
      </header>

      <div className="konten">
        {galat ? (
          <p className="pesan-galat" role="alert">
            {galat}
          </p>
        ) : null}

        <div className="belah belah--detail">
          <article className="lembar">
            <header className="lembar__kop">
              <p className="lembar__instansi">{pengaturan.nama_instansi}</p>
              {pengaturan.alamat ? (
                <p className="lembar__alamat">{pengaturan.alamat}</p>
              ) : null}
            </header>

            <div className="lembar__meta">
              <dl>
                <div>
                  <dt>Nomor</dt>
                  <dd>{surat.nomor_surat}</dd>
                </div>
                <div>
                  <dt>Tanggal</dt>
                  <dd>{tanggalPanjang(surat.tanggal)}</dd>
                </div>
                <div>
                  <dt>Lampiran</dt>
                  <dd>{surat.lampiran_nama ?? '—'}</dd>
                </div>
                <div>
                  <dt>Perihal</dt>
                  <dd className="lembar__perihal">{surat.perihal}</dd>
                </div>
              </dl>
            </div>

            <p className="lembar__kepada">
              Kepada
              <br />
              <strong>{surat.tujuan}</strong>
            </p>

            <div className="lembar__isi">
              {surat.isi ? (
                surat.isi.split(/\n{2,}/).map((paragraf, i) => <p key={i}>{paragraf}</p>)
              ) : (
                <p className="lembar__kosong">Isi surat belum diisi.</p>
              )}
            </div>

            <div className="lembar__ttd">
              <p>
                {pengaturan.kota ? `${pengaturan.kota}, ` : ''}
                {tanggalPanjang(surat.tanggal)}
              </p>
              <p className="lembar__ttd-nama">{surat.penandatangan || '…………………'}</p>
            </div>
          </article>

          <aside className="panel">
            <div className="panel__blok">
              <p className="panel__label">Status</p>
              <StatusPill status={surat.status} />
            </div>

            <div className="panel__blok">
              <p className="panel__label">Dicatat oleh</p>
              <p className="panel__nilai">{pembuat ?? '—'}</p>
              <p className="panel__ket">
                {new Intl.DateTimeFormat('id-ID', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(surat.created_at))}
              </p>
            </div>

            <div className="panel__blok">
              <p className="panel__label">Lampiran</p>
              {surat.lampiran_path ? (
                <button type="button" className="tautan-kecil" onClick={bukaLampiran}>
                  {surat.lampiran_nama ?? 'Buka lampiran'}
                </button>
              ) : (
                <p className="panel__ket">Tidak ada lampiran.</p>
              )}
            </div>

            {bisaUbah ? (
              <div className="panel__blok panel__blok--akhir">
                <button
                  type="button"
                  className="btn btn--bahaya btn--penuh"
                  onClick={hapus}
                  disabled={proses}
                >
                  Hapus surat
                </button>
                <p className="panel__ket">
                  Nomor {surat.nomor_urut} tahun {surat.tahun} tidak akan dipakai ulang.
                </p>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  )
}
