import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { pesanError } from '../lib/errors'
import type { FilterStatus, StatistikSurat, Surat } from '../lib/types'

/** Buang karakter yang merusak sintaks filter PostgREST */
function bersihkanKueri(teks: string): string {
  return teks.replace(/[,()%*\\]/g, ' ').trim()
}

export function useSuratList(kueri: string, status: FilterStatus) {
  const [daftar, setDaftar] = useState<Surat[]>([])
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [versi, setVersi] = useState(0)

  const muatUlang = useCallback(() => setVersi((n) => n + 1), [])

  useEffect(() => {
    let aktif = true
    const timer = window.setTimeout(async () => {
      setMemuat(true)
      setError(null)

      let query = supabase
        .from('surat')
        .select('*')
        .order('tahun', { ascending: false })
        .order('nomor_urut', { ascending: false })
        .limit(200)

      if (status !== 'semua') query = query.eq('status', status)

      const kata = bersihkanKueri(kueri)
      if (kata) {
        query = query.or(
          `tujuan.ilike.%${kata}%,perihal.ilike.%${kata}%,nomor_surat.ilike.%${kata}%`,
        )
      }

      const { data, error: err } = await query
      if (!aktif) return

      if (err) {
        setError(pesanError(err))
        setDaftar([])
      } else {
        setDaftar((data ?? []) as Surat[])
      }
      setMemuat(false)
    }, kueri ? 250 : 0)

    return () => {
      aktif = false
      window.clearTimeout(timer)
    }
  }, [kueri, status, versi])

  return { daftar, memuat, error, muatUlang }
}

export function useStatistik(versi: number) {
  const [statistik, setStatistik] = useState<StatistikSurat | null>(null)

  useEffect(() => {
    let aktif = true
    supabase
      .rpc('statistik_surat')
      .then(({ data }) => {
        if (aktif && data) setStatistik(data as StatistikSurat)
      })
    return () => {
      aktif = false
    }
  }, [versi])

  return statistik
}
