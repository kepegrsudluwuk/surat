import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Field } from '../components/Field'
import { useAuth } from '../hooks/useAuth'
import { pesanError } from '../lib/errors'
import { isSupabaseConfigured } from '../lib/supabase'

export default function Login() {
  const { session, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [kendala, setKendala] = useState<string | null>(null)
  const [proses, setProses] = useState(false)

  if (session) return <Navigate to="/surat" replace />

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProses(true)
    setKendala(null)
    try {
      await signIn(email, password)
    } catch (err) {
      setKendala(pesanError(err))
    } finally {
      setProses(false)
    }
  }

  return (
    <div className="login">
      <section className="login__sisi">
        <div className="login__kepala">
          <div className="brand brand--besar">
            <span className="brand__bar" aria-hidden="true" />
            <span>
              <span className="brand__nama">SIM Surat</span>
              <span className="brand__sub">Arsip surat keluar</span>
            </span>
          </div>

          <h1 className="login__judul">
            Satu surat, satu nomor. Tidak ada yang dobel.
          </h1>

          <p className="login__ringkas">
            Nomor surat diambil dari database pada saat surat disimpan, bukan dihitung di
            browser. Dua orang yang menekan simpan bersamaan tetap mendapat nomor berbeda.
          </p>
        </div>

        <div className="login__contoh" aria-hidden="true">
          <span className="login__contoh-tab">Contoh agenda</span>
          <p className="login__contoh-nomor">014/SIM/XII/2026</p>
          <p className="login__contoh-teks">Undangan rapat koordinasi tata naskah dinas</p>
        </div>

        <p className="login__catatan">
          Aplikasi internal. Akun dibuat oleh administrator, tidak ada pendaftaran mandiri.
        </p>
      </section>

      <section className="login__form">
        <div className="login__kotak">
          <h2 className="login__form-judul">Masuk</h2>
          <p className="login__form-sub">Gunakan email dan password yang diberikan administrator.</p>

          {!isSupabaseConfigured ? (
            <div className="peringatan" role="alert">
              <strong>Konfigurasi belum lengkap.</strong>
              <p>
                Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di
                file <code>.env</code>, lalu jalankan ulang server pengembangan. Lihat
                <code> README.md</code> langkah 3.
              </p>
            </div>
          ) : null}

          <form onSubmit={kirim} noValidate>
            <Field label="Email" htmlFor="email" wajib>
              <input
                id="email"
                className="input"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>

            <Field label="Password" htmlFor="password" wajib>
              <input
                id="password"
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Field>

            {kendala ? (
              <p className="pesan-galat" role="alert">
                {kendala}
              </p>
            ) : null}

            <button type="submit" className="btn btn--penuh" disabled={proses}>
              {proses ? 'Memeriksa…' : 'Masuk'}
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
