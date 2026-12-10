/**
 * Menerjemahkan error Supabase / PostgreSQL menjadi kalimat yang bisa
 * ditindaklanjuti pengguna. Pesan asli dari database (raise exception)
 * biasanya sudah berbahasa Indonesia dan diteruskan apa adanya.
 */
const PESAN_UMUM: Record<string, string> = {
  'Invalid login credentials': 'Email atau password salah.',
  'Email not confirmed': 'Email belum dikonfirmasi. Hubungi administrator.',
  'User already registered': 'Email tersebut sudah terdaftar.',
  'Signups not allowed for this instance':
    'Pendaftaran mandiri dinonaktifkan. Minta administrator membuatkan akun.',
  'Email rate limit exceeded': 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
  'Failed to fetch':
    'Tidak dapat menghubungi server. Periksa koneksi internet dan konfigurasi Supabase.',
  'JWT expired': 'Sesi berakhir. Silakan login ulang.',
  'Auth session missing!': 'Sesi berakhir. Silakan login ulang.',
}

const PESAN_KODE: Record<string, string> = {
  '23505': 'Data dengan nomor yang sama sudah ada. Muat ulang halaman lalu coba lagi.',
  '23503': 'Data terkait tidak ditemukan.',
  '42501': 'Anda tidak punya izin untuk tindakan ini.',
  PGRST301: 'Sesi berakhir. Silakan login ulang.',
  PGRST116: 'Data tidak ditemukan.',
}

export function pesanError(error: unknown): string {
  if (!error) return 'Terjadi kesalahan yang tidak diketahui.'

  if (typeof error === 'string') return error

  if (error instanceof Error) {
    return PESAN_UMUM[error.message] ?? error.message
  }

  if (typeof error === 'object') {
    const e = error as { message?: string; code?: string; details?: string }
    if (e.code && PESAN_KODE[e.code]) return PESAN_KODE[e.code]
    if (e.message && PESAN_UMUM[e.message]) return PESAN_UMUM[e.message]
    if (e.message) return e.message
    if (e.details) return e.details
  }

  return 'Terjadi kesalahan. Coba lagi.'
}
