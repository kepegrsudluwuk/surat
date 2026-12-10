import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

interface AuthValue {
  session: Session | null
  profile: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [versiProfil, setVersiProfil] = useState(0)

  useEffect(() => {
    let aktif = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!aktif) return
        setSession(data.session)
      })
      .finally(() => {
        if (aktif) setLoading(false)
      })

    // Catatan: jangan memanggil Supabase lain di dalam callback ini secara
    // sinkron — dapat menyebabkan deadlock pada klien auth.
    const { data: langganan } = supabase.auth.onAuthStateChange((_event, sesi) => {
      setSession(sesi)
      setLoading(false)
    })

    return () => {
      aktif = false
      langganan.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id ?? null

  useEffect(() => {
    if (!userId) {
      setProfile(null)
      return
    }

    let aktif = true
    supabase
      .from('profiles')
      .select('id, nama, nip, jabatan, role, created_at')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (aktif) setProfile((data as Profile | null) ?? null)
      })

    return () => {
      aktif = false
    }
  }, [userId, versiProfil])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    setVersiProfil((n) => n + 1)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({ session, profile, loading, signIn, signOut, refreshProfile }),
    [session, profile, loading, signIn, signOut, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return ctx
}
