import type { ReactNode } from 'react'

/** Um campo com a mensagem de erro logo abaixo. */
export function Campo({ erro, children }: { erro?: string; children: ReactNode }) {
  return (
    <div className="campo-bloco">
      {children}
      {erro && (
        <p className="erro-campo" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}
