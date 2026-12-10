import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { inisial } from '../lib/format'
import { useToast } from './Toast'

const NAV = [
  { ke: '/surat', label: 'Daftar surat', end: true },
  { ke: '/surat/baru', label: 'Surat baru', end: false },
  { ke: '/akun', label: 'Akun & pengaturan', end: true },
]

export function AppShell() {
  const { profile, session, signOut } = useAuth()
  const kirimToast = useToast()
  const navigate = useNavigate()

  async function keluar() {
    await signOut()
    kirimToast('Anda sudah keluar.')
    navigate('/login', { replace: true })
  }

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">
          <span className="brand__bar" aria-hidden="true" />
          <span>
            <span className="brand__nama">SIM Surat</span>
            <span className="brand__sub">Arsip surat keluar</span>
          </span>
        </div>

        <nav className="nav" aria-label="Navigasi utama">
          {NAV.map((item) => (
            <NavLink
              key={item.ke}
              to={item.ke}
              end={item.end}
              className={({ isActive }) => `nav__link${isActive ? ' nav__link--aktif' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="rail__kaki">
          <div className="user">
            <span className="user__av" aria-hidden="true">
              {profile ? inisial(profile.nama) : '··'}
            </span>
            <span className="user__meta">
              <span className="user__nama">
                {profile?.nama ?? session?.user.email ?? 'Memuat…'}
              </span>
              <span className="user__role">
                {profile
                  ? profile.role === 'admin'
                    ? 'Administrator'
                    : 'Staf'
                  : 'Memuat profil…'}
              </span>
            </span>
          </div>
          <button type="button" className="btn btn--ghost btn--kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
