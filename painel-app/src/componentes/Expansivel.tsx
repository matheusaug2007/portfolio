import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { MOLA_ABRIR } from '../lib/movimento'

export function Expansivel({ aberto, children }: { aberto: boolean; children: ReactNode }) {
  const parado = useReducedMotion()

  return (
    <AnimatePresence initial={false}>
      {aberto && (
        <motion.div
          className="expansivel"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={parado ? { duration: 0 } : MOLA_ABRIR}
        >
          <div className="expansivel-corpo">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
