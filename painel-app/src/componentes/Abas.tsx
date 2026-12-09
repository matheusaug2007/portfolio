import { LayoutGroup, motion } from 'motion/react'
import { useEffect, useId, useRef } from 'react'
import type { Status } from '../dados/tipos'
import { MOLA_ABA } from '../lib/movimento'

export interface Aba {
  valor: string
  rotulo: string
  quantidade: number
  status?: Status
}

interface Props {
  nome: string
  abas: Aba[]
  ativa: string
  aoTocar: (valor: string) => void
}

export function Abas({ nome, abas, ativa, aoTocar }: Props) {
  const caixa = useRef<HTMLDivElement>(null)
  const grupo = useId()

  // No celular a aba escolhida pode começar fora da tela.
  useEffect(() => {
    caixa.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [ativa])

  return (
    <LayoutGroup id={grupo}>
      {/* layoutScroll: o indicador considera a rolagem lateral. */}
      <motion.div ref={caixa} layoutScroll className="abas" role="group" aria-label={nome}>
        {abas.map((aba) => (
          <button key={aba.valor} type="button" aria-pressed={aba.valor === ativa} onClick={() => aoTocar(aba.valor)}>
            {aba.status && <span className={`ponto ${aba.status}`} />}
            {aba.rotulo}
            <small>{aba.quantidade}</small>
            {aba.valor === ativa && (
              <motion.span layoutId="indicador" className="aba-indicador" transition={MOLA_ABA} />
            )}
          </button>
        ))}
      </motion.div>
    </LayoutGroup>
  )
}
