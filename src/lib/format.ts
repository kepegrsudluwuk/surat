const BULAN_ROMAWI = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
]

/** "2026-12-10" -> Date lokal (hindari pergeseran zona waktu) */
export function keTanggal(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}T00:00:00`)
}

/** 10 Desember 2026 */
export function tanggalPanjang(iso: string): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(keTanggal(iso))
}

/** 10/12/2026 */
export function tanggalPendek(iso: string): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(keTanggal(iso))
}

/** Tanggal hari ini dalam format yang diminta <input type="date"> */
export function hariIniISO(): string {
  const sekarang = new Date()
  const lokal = new Date(sekarang.getTime() - sekarang.getTimezoneOffset() * 60_000)
  return lokal.toISOString().slice(0, 10)
}

/**
 * Pratinjau nomor surat. Angka final tetap ditentukan server (RPC buat_surat),
 * jadi ini murni tampilan.
 */
export function nomorPratinjau(urut: number, kode: string, tanggalISO: string): string {
  const tgl = keTanggal(tanggalISO || hariIniISO())
  const bulan = BULAN_ROMAWI[tgl.getMonth()] ?? 'I'
  return `${String(urut).padStart(3, '0')}/${kode || 'SIM'}/${bulan}/${tgl.getFullYear()}`
}

/** Dipakai untuk membuang akhiran "S.Kom." saat menampilkan singkatan */
export function inisial(nama: string): string {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((kata) => kata[0]?.toUpperCase() ?? '')
    .join('')
}
