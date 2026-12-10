import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Pengaturan } from '../lib/types'

const BAWAAN: Pengaturan = {
  id: true,
  nama_instansi: 'Nama Instansi',
  kode_surat: 'SIM',
  alamat: '',
  kota: '',
  penandatangan_default: '',
}

export function usePengaturan() {
  const [pengaturan, setPengaturan] = useState<Pengaturan>(BAWAAN)
  const [memuat, setMemuat] = useState(true)

  useEffect(() => {
    let aktif = true
    supabase
      .from('pengaturan')
      .select('*')
      .maybeSingle()
      .then(({ data }) => {
        if (!aktif) return
        if (data) setPengaturan({ ...BAWAAN, ...(data as Pengaturan) })
        setMemuat(false)
      })
    return () => {
      aktif = false
    }
  }, [])

  return { pengaturan, memuat, setPengaturan }
}
