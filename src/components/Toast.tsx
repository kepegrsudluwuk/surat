import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type Tone = 'ok' | 'error'

interface PesanToast {
  id: number
  teks: string
  tone: Tone
}

type KirimToast = (teks: string, tone?: Tone) => void

const ToastContext = createContext<KirimToast>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [daftar, setDaftar] = useState<PesanToast[]>([])
  const nomor = useRef(0)

  const kirim = useCallback<KirimToast>((teks, tone = 'ok') => {
    nomor.current += 1
    setDaftar((lama) => [...lama, { id: nomor.current, teks, tone }])
  }, [])

  useEffect(() => {
    if (daftar.length === 0) return
    const timer = window.setTimeout(() => {
      setDaftar((lama) => lama.slice(1))
    }, 4200)
    return () => window.clearTimeout(timer)
  }, [daftar])

  return (
    <ToastContext.Provider value={kirim}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {daftar.map((pesan) => (
          <p key={pesan.id} className={`toast toast--${pesan.tone}`}>
            {pesan.teks}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): KirimToast {
  return useContext(ToastContext)
}
