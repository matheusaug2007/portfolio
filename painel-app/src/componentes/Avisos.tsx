// Aviso de confirmação, com "Desfazer" em contagem regressiva (adaptado do Timed Undo Action).
import { Check, TriangleAlert, Undo2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

interface Aviso {
  id: number
  texto: string
  desfazer?: () => void
  erro?: boolean
}

type Avisar = (texto: string, desfazer?: () => void, erro?: boolean) => void

const Contexto = createContext<Avisar>(() => {})
export const useAvisar = () => useContext(Contexto)

let proximo = 0

export function ProvedorAvisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)

  const avisar = useCallback<Avisar>(
    (texto, desfazer, erro) => setAviso({ id: ++proximo, texto, desfazer, erro }),
    [],
  )
  // Só fecha o próprio aviso: o que está saindo não pode levar o novo junto.
  const fechar = useCallback((id: number) => setAviso((atual) => (atual?.id === id ? null : atual)), [])

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div className="avisos" role="status">
        <AnimatePresence>{aviso && <Caixa key={aviso.id} aviso={aviso} fechar={fechar} />}</AnimatePresence>
      </div>
    </Contexto.Provider>
  )
}

function Caixa({ aviso, fechar }: { aviso: Aviso; fechar: (id: number) => void }) {
  const [segundos, setSegundos] = useState(aviso.desfazer ? 5 : aviso.erro ? 6 : 3)

  useEffect(() => {
    const espera = setTimeout(
      () => (segundos <= 1 ? fechar(aviso.id) : setSegundos(segundos - 1)),
      1000,
    )
    return () => clearTimeout(espera)
  }, [segundos, aviso.id, fechar])

  return (
    <motion.div
      className="aviso"
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 250, damping: 22 }}
    >
      {aviso.erro ? <TriangleAlert size={17} /> : <Check size={17} />}
      <span className="aviso-texto">{aviso.texto}</span>
      {aviso.desfazer && (
        <button
          type="button"
          onClick={() => {
            aviso.desfazer?.()
            fechar(aviso.id)
          }}
        >
          <Undo2 size={15} />
          Desfazer
          <span className="aviso-contagem" aria-hidden="true">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.b
                key={segundos}
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
              >
                {segundos}
              </motion.b>
            </AnimatePresence>
          </span>
        </button>
      )}
    </motion.div>
  )
}
