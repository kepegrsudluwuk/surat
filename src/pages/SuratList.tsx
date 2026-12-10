import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusPill } from '../components/StatusPill'
import { useStatistik, useSuratList } from '../hooks/useSurat'
import { tanggalPendek } from '../lib/format'
import type { FilterStatus } from '../lib/types'

const FILTER: { nilai: FilterStatus; label: string }[] = [
  { nilai: 'semua', label: 'Semua' },
  { nilai: 'draft', label: 'Draft' },
  { nilai: 'terkirim', label: 'Terkirim' },
]

export default function SuratList() {
  const [kueri, setKueri] = useState('')
  const [status, setStatus] = useState<FilterStatus>('semua')
  const { daftar, memuat, error } = useSuratList(kueri, status)
  const statistik = useStatistik(0)

  const adaPenyaring = kueri.trim() !== '' || status !== 'semua'

  return (
    <div className="halaman">
      <header className="topbar">
        <div>
          <h1 className="judul-halaman">Surat keluar</h1>
          {statistik ? (
            <p className="topbar__meta">
              {statistik.total} surat tercatat · {statistik.draft} draft ·{' '}
              {statistik.terkirim} terkirim · {statistik.tahun_ini} tahun ini
            </p>
          ) : (
            <p className="topbar__meta">Memuat ringkasan…</p>
          )}
        </div>
        <Link to="/surat/baru" className="btn">
          Buat surat
        </Link>
      </header>

      <div className="konten">
        <div className="toolbar">
          <div className="cari">
            <label className="sr-only" htmlFor="cari">
              Cari nomor, tujuan, atau perihal
            </label>
            <input
              id="cari"
              className="input"
              type="search"
              placeholder="Cari nomor, tujuan, atau perihal"
              value={kueri}
              onChange={(e) => setKueri(e.target.value)}
            />
          </div>

          <div className="segmen" role="group" aria-label="Saring berdasarkan status">
            {FILTER.map((item) => (
              <button
                key={item.nilai}
                type="button"
                className={`segmen__tombol${status === item.nilai ? ' segmen__tombol--aktif' : ''}`}
                aria-pressed={status === item.nilai}
                onClick={() => setStatus(item.nilai)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <p className="pesan-galat" role="alert">
            {error}
          </p>
        ) : null}

        {memuat ? (
          <p className="keadaan">Memuat daftar surat…</p>
        ) : daftar.length === 0 ? (
          <div className="kosong">
            <p className="kosong__judul">
              {adaPenyaring ? 'Tidak ada surat yang cocok' : 'Belum ada surat'}
            </p>
            <p className="kosong__teks">
              {adaPenyaring
                ? 'Coba kata kunci lain atau ubah saringan status.'
                : 'Surat pertama yang Anda simpan akan mendapat nomor 001 untuk tahun berjalan.'}
            </p>
            {adaPenyaring ? (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setKueri('')
                  setStatus('semua')
                }}
              >
                Hapus saringan
              </button>
            ) : (
              <Link to="/surat/baru" className="btn">
                Buat surat pertama
              </Link>
            )}
          </div>
        ) : (
          <table className="ledger">
            <caption className="sr-only">Daftar surat keluar</caption>
            <thead>
              <tr>
                <th scope="col">Nomor</th>
                <th scope="col">Tanggal</th>
                <th scope="col">Surat</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Tindakan</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((surat) => (
                <tr key={surat.id}>
                  <td data-label="Nomor" className="ledger__nomor">
                    {surat.nomor_surat}
                  </td>
                  <td data-label="Tanggal" className="ledger__tanggal">
                    {tanggalPendek(surat.tanggal)}
                  </td>
                  <td data-label="Surat" className="ledger__surat">
                    <Link to={`/surat/${surat.id}`} className="ledger__perihal">
                      {surat.perihal}
                    </Link>
                    <span className="ledger__tujuan">{surat.tujuan}</span>
                  </td>
                  <td data-label="Status">
                    <StatusPill status={surat.status} />
                  </td>
                  <td className="ledger__aksi">
                    <Link to={`/surat/${surat.id}`} className="tautan-kecil">
                      Buka
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
