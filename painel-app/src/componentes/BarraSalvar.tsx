import { Check } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

export type EstadoSalvar = 'parado' | 'salvando' | 'salvo'

interface Props {
  visivel: boolean
  estado: EstadoSalvar
  aoSalvar: () => void
  aoDescartar: () => void
}

const LARGURA = 140
const ALTURA = 52

/** Aparece quando há mudança. O botão encolhe, gira e vira "Salvo" (adaptado do Save Toggle). */
export function BarraSalvar({ visivel, estado, aoSalvar, aoDescartar }: Props) {
  const parado = useReducedMotion()
  const girando = estado === 'salvando'

  return (
    <AnimatePresence>
      {visivel && (
        <motion.div
          className="barra-salvar"
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={parado ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
        >
          <button type="button" className="texto-botao" disabled={estado !== 'parado'} onClick={aoDescartar}>
            Descartar
          </button>

          <motion.button
            type="button"
            className="botao botao-salvar"
            disabled={estado !== 'parado'}
            onClick={aoSalvar}
            initial={false}
            animate={{ width: girando ? ALTURA : LARGURA, height: ALTURA }}
            transition={parado ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 22, mass: 1 }}
            aria-label={girando ? 'Salvando' : undefined}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {estado === 'parado' && (
                <motion.span
                  key="parado"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14, x: -16 }}
                >
                  Salvar
                </motion.span>
              )}

              {estado === 'salvando' && (
                <motion.svg
                  key="salvando"
                  viewBox="0 0 26 26"
                  width="26"
                  height="26"
                  initial={{ opacity: 0, scale: 0.8, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.8, filter: 'blur(4px)' }}
                >
                  <circle cx="13" cy="13" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" fill="none" />
                  <motion.path
                    d="M13 3 A10 10 0 0 1 23 13"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                    style={{ originX: '13px', originY: '13px' }}
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 0.7, ease: 'linear' }}
                  />
                </motion.svg>
              )}

              {estado === 'salvo' && (
                <motion.span
                  key="salvo"
                  className="salvo"
                  initial={{ opacity: 0, scale: 0.5, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
                >
                  <Check size={20} /> Salvo
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
