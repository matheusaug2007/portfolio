import { LayoutGroup, motion } from 'motion/react'
import { useId } from 'react'
import type { Status } from '../dados/tipos'
import { entrada, MOLA_ABA } from '../lib/movimento'

export interface Opcao<T extends string> {
  valor: T
  rotulo: string
  status?: Status
}

interface Props<T extends string> {
  nome: string
  opcoes: Opcao<T>[]
  marcadas: readonly T[]
  aoTocar: (valor: T) => void
  /** Escolha única: o destaque desliza de uma opção para outra. */
  unica?: boolean
  /** Posição na fila de entrada. Só anima dentro do painel de filtros. */
  ordem?: number
}

export function Escolhas<T extends string>({ nome, opcoes, marcadas, aoTocar, unica, ordem = 0 }: Props<T>) {
  const grupo = useId()

  return (
    <LayoutGroup id={grupo}>
      <div className={unica ? 'escolhas escolhas-unica' : 'escolhas'} role="group" aria-label={nome}>
        {opcoes.map((opcao, i) => {
          const marcada = marcadas.includes(opcao.valor)
          return (
            <motion.button
              key={opcao.valor}
              type="button"
              className="escolha"
              variants={entrada}
              custom={ordem + i}
              aria-pressed={marcada}
              onClick={() => aoTocar(opcao.valor)}
            >
              {unica && marcada && (
                <motion.span layoutId="pilula" className="escolha-pilula" transition={MOLA_ABA} />
              )}
              <span className="escolha-conteudo">
                {opcao.status && <span className={`ponto ${opcao.status}`} />}
                {opcao.rotulo}
              </span>
            </motion.button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}
