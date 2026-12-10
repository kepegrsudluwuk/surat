import { tanggalPanjang } from '../lib/format'
import type { SuratStatus } from '../lib/types'
import { StatusPill } from './StatusPill'

interface SlipProps {
  nomor: string
  tanggal: string
  tujuan: string
  perihal: string
  penandatangan: string
  status?: SuratStatus
  kosong?: boolean
}

/**
 * Kartu agenda: pratinjau surat yang terisi sambil mengetik.
 * Tab di atas meniru tab folder arsip — satu-satunya elemen dekoratif
 * di aplikasi ini.
 */
export function SlipSurat({
  nomor,
  tanggal,
  tujuan,
  perihal,
  penandatangan,
  status = 'draft',
  kosong = false,
}: SlipProps) {
  return (
    <article className={`slip${kosong ? ' slip--kosong' : ''}`} aria-label="Pratinjau kartu agenda">
      <span className="slip__tab">Agenda surat</span>

      <p className="slip__label">Nomor surat</p>
      <p className="slip__nomor">{nomor || '—/—/—/—'}</p>

      <dl className="slip__grid">
        <div>
          <dt>Tanggal</dt>
          <dd>{tanggal ? tanggalPanjang(tanggal) : '—'}</dd>
        </div>
        <div>
          <dt>Tujuan</dt>
          <dd>{tujuan || 'Belum diisi'}</dd>
        </div>
        <div className="slip__grid-lebar">
          <dt>Perihal</dt>
          <dd>{perihal || 'Belum diisi'}</dd>
        </div>
        <div className="slip__grid-lebar">
          <dt>Penandatangan</dt>
          <dd>{penandatangan || 'Belum diisi'}</dd>
        </div>
      </dl>

      <div className="slip__foot">
        <StatusPill status={status} />
        <span className="slip__catatan">Nomor final diterbitkan saat surat disimpan.</span>
      </div>
    </article>
  )
}
