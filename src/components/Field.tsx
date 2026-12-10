import type { ReactNode } from 'react'

interface FieldProps {
  label: string
  htmlFor: string
  hint?: string
  children: ReactNode
  wajib?: boolean
}

export function Field({ label, htmlFor, hint, children, wajib }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>
        {label}
        {wajib ? <span className="field__wajib"> wajib</span> : null}
      </label>
      {children}
      {hint ? <p className="field__hint">{hint}</p> : null}
    </div>
  )
}
