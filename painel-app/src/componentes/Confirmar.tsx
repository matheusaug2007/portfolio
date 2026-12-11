import { useEffect, useRef } from 'react'

interface Props {
  aberto: boolean
  titulo: string
  confirmar: string
  cancelar: string
  /** Para ações que não dá para desfazer. */
  perigo?: boolean
  aoConfirmar: () => void
  aoCancelar: () => void
}

/** Painel de baixo no celular e caixa no meio no computador. */
export function Confirmar({ aberto, titulo, confirmar, cancelar, perigo, aoConfirmar, aoCancelar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const caixa = dialogo.current
    if (!caixa) return
    if (aberto && !caixa.open) caixa.showModal()
    if (!aberto && caixa.open) caixa.close()
  }, [aberto])

  return (
    <dialog
      ref={dialogo}
      className="painel painel-confirmar"
      aria-label={titulo}
      // Esc e toque fora são o mesmo que cancelar.
      onCancel={(e) => {
        e.preventDefault()
        aoCancelar()
      }}
      onClick={(e) => e.target === e.currentTarget && aoCancelar()}
    >
      <div className="painel-corpo">
        <h2>{titulo}</h2>
        <footer>
          <button type="button" className="botao botao-contorno" onClick={aoCancelar}>
            {cancelar}
          </button>
          <button type="button" className={perigo ? 'botao botao-perigo' : 'botao'} onClick={aoConfirmar}>
            {confirmar}
          </button>
        </footer>
      </div>
    </dialog>
  )
}
