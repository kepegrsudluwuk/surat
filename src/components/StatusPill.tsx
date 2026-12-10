import type { SuratStatus } from '../lib/types'

const TEKS: Record<SuratStatus, string> = {
  draft: 'Draft',
  terkirim: 'Terkirim',
}

export function StatusPill({ status }: { status: SuratStatus }) {
  return <span className={`pill pill--${status}`}>{TEKS[status]}</span>
}
