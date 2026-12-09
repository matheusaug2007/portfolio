import { Check, Copy } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto)
  } catch {
    // Em http na rede local (teste pelo celular) não existe navigator.clipboard.
    const area = document.createElement('textarea')
    area.value = texto
    document.body.append(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
}

/** O ícone vira um "certo" ao copiar (adaptado do Copy Confirm). */
export function Copiar({ texto, nome }: { texto: string; nome: string }) {
  const [feito, setFeito] = useState(false)

  useEffect(() => {
    if (!feito) return
    const espera = setTimeout(() => setFeito(false), 1600)
    return () => clearTimeout(espera)
  }, [feito])

  return (
    <button
      type="button"
      className="redondo copiar"
      aria-label={feito ? 'Copiado' : `Copiar ${nome}`}
      onClick={() => copiar(texto).then(() => setFeito(true))}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={feito ? 'feito' : 'copiar'}
          initial={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }}
          transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
        >
          {feito ? <Check size={16} /> : <Copy size={16} />}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
