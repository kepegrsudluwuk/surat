import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * true hanya jika .env sudah diisi. Dipakai untuk menampilkan panduan
 * konfigurasi alih-alih layar putih saat env belum lengkap.
 */
export const isSupabaseConfigured =
  Boolean(url) &&
  Boolean(anonKey) &&
  url.startsWith('https://') &&
  !anonKey.startsWith('isi-')

// Nilai pengganti agar aplikasi tidak crash saat env kosong.
export const supabase = createClient(
  isSupabaseConfigured ? url : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? anonKey : 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)
