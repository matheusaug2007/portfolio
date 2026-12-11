import { motion } from 'motion/react'
import { MOLA_DIA } from '../lib/movimento'

interface Props {
  ligado: boolean
  aoMudar: (ligado: boolean) => void
  /** Para leitores de tela. */
  rotulo: string
  /** Texto ao lado, que muda com o estado. */
  texto?: string
}

/** A bolinha desliza de um lado ao outro (mesmo movimento do destaque do calendário). */
export function Interruptor({ ligado, aoMudar, rotulo, texto }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      className="interruptor"
      data-ligado={ligado}
      onClick={() => aoMudar(!ligado)}
    >
      <span className="interruptor-trilho">
        <motion.span layout transition={MOLA_DIA} className="interruptor-bola" />
      </span>
      {texto && <span>{texto}</span>}
    </button>
  )
}
