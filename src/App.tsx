import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { ToastProvider } from './components/Toast'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Login from './pages/Login'

// Halaman dalam dimuat terpisah agar login tampil lebih cepat
const SuratList = lazy(() => import('./pages/SuratList'))
const SuratBaru = lazy(() => import('./pages/SuratBaru'))
const SuratDetail = lazy(() => import('./pages/SuratDetail'))
const Akun = lazy(() => import('./pages/Akun'))

function PerluLogin({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="layar-tunggu">
        <p>Memuat sesi…</p>
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />

  return <>{children}</>
}

function TidakDitemukan() {
  return (
    <div className="halaman">
      <div className="konten">
        <div className="kosong">
          <p className="kosong__judul">Halaman tidak ada</p>
          <p className="kosong__teks">Alamat yang Anda buka tidak dikenali aplikasi.</p>
        </div>
      </div>
    </div>
  )
}

function HalamanMemuat() {
  return (
    <div className="halaman">
      <div className="konten">
        <p className="keadaan">Memuat halaman…</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Suspense fallback={<HalamanMemuat />}>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              element={
                <PerluLogin>
                  <AppShell />
                </PerluLogin>
              }
            >
              <Route path="/surat" element={<SuratList />} />
              <Route path="/surat/baru" element={<SuratBaru />} />
              <Route path="/surat/:id" element={<SuratDetail />} />
              <Route path="/akun" element={<Akun />} />
            </Route>

            <Route path="/" element={<Navigate to="/surat" replace />} />
            <Route path="*" element={<TidakDitemukan />} />
          </Routes>
        </Suspense>
      </ToastProvider>
    </AuthProvider>
  )
}
