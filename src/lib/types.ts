export type SuratStatus = 'draft' | 'terkirim'
export type Role = 'admin' | 'staf'

export interface Profile {
  id: string
  nama: string
  nip: string | null
  jabatan: string | null
  role: Role
  created_at: string
}

export interface Surat {
  id: string
  nomor_urut: number
  nomor_surat: string
  tahun: number
  tanggal: string
  tujuan: string
  perihal: string
  isi: string
  penandatangan: string
  status: SuratStatus
  lampiran_path: string | null
  lampiran_nama: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export interface Pengaturan {
  id: boolean
  nama_instansi: string
  kode_surat: string
  alamat: string
  kota: string
  penandatangan_default: string
}

export interface StatistikSurat {
  total: number
  draft: number
  terkirim: number
  tahun_ini: number
}

export type FilterStatus = 'semua' | SuratStatus
