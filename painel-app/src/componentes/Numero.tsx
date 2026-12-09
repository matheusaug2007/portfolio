import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

/** Dígitos que rolam ao aparecer e quando mudam (adaptado do Pagination). */
export function Numero({ texto }: { texto: string }) {
  const parado = useReducedMotion()
  if (parado) return <>{texto}</>

  const letras = [...texto]

  return (
    <>
      <span className="so-leitor">{texto}</span>
      <span className="rolo" aria-hidden="true">
        {letras.map((letra, i) => (
          // Contada a partir do fim, para unidade continuar sendo unidade.
          <span key={letras.length - i} className="rolo-casa">
            <AnimatePresence mode="popLayout">
              <motion.span
                key={letra}
                initial={{ y: '70%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '-70%', opacity: 0 }}
                transition={{ type: 'spring', duration: 0.45, bounce: 0.15, delay: i * 0.025 }}
              >
                {letra}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </>
  )
}
