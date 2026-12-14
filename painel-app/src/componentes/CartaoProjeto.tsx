import { useSortable } from '@dnd-kit/react/sortable'
import { ArrowRightLeft, CornerDownRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { NOME_STATUS, NOME_TIPO, STATUS, type Status, type Trabalho } from '../dados/tipos'
import { dataCurta, moeda, urgencia } from '../lib/formatos'
import { Icone } from './Icone'
import { SeloSite } from './Manutencao'
import { Seletor } from './Seletor'

interface Props {
  trabalho: Trabalho
  aReceber: number
  /** Posição na grade ou na coluna. */
  indice: number
  /** Só no quadro: a coluna onde o cartão está. */
  coluna?: string
  /** Entrada em sequência. Desligada depois do primeiro arraste, para não repetir. */
  animar: boolean
  /** Só no celular: cartão curto, com um botão para trocar o status. */
  aoMover?: (status: Status) => void
}

export function CartaoProjeto({ trabalho, aReceber, indice, coluna, animar, aoMover }: Props) {
  // O próprio link é o que se arrasta: um toque abre, segurar ou puxar move.
  // Com o botão de mover, o cartão inteiro se move, mas só o link serve de alça.
  const { ref, handleRef } = useSortable({
    id: trabalho.id,
    index: indice,
    group: coluna,
    type: 'cartao',
    accept: 'cartao',
  })
  const emAberto = trabalho.status === 'ativo' || trabalho.status === 'pausado'
  const curto = coluna !== undefined || aoMover !== undefined
  const classes = ['cartao', curto && 'cartao-quadro', animar && 'entrando'].filter(Boolean).join(' ')

  const cartao = (
    <Link
      ref={aoMover ? handleRef : ref}
      to={`/projeto/${trabalho.id}`}
      className={classes}
      style={{ '--ordem': Math.min(indice, 8) } as CSSProperties}
      draggable={false}
    >
      <div className="cartao-topo">
        <Icone trabalho={trabalho} />
        {curto ? (
          <h2>{trabalho.nome}</h2>
        ) : (
          <span className="situacao">
            <span className={`ponto ${trabalho.status}`} />
            {NOME_STATUS[trabalho.status]}
          </span>
        )}
        <SeloSite trabalho={trabalho} />
      </div>

      {!curto && <h2>{trabalho.nome}</h2>}

      {!curto && trabalho.tipos.length > 0 && (
        <ul className="etiquetas">
          {trabalho.tipos.map((tipo) => (
            <li key={tipo}>{NOME_TIPO[tipo]}</li>
          ))}
        </ul>
      )}

      {!curto && emAberto && trabalho.proximo_passo && (
        <p className="cartao-passo">
          <CornerDownRight size={16} aria-label="Próximo passo" />
          {trabalho.proximo_passo}
        </p>
      )}

      {!curto && ((emAberto && trabalho.prazo) || aReceber > 0) && (
        <div className="cartao-rodape">
          {emAberto && trabalho.prazo && (
            <span className={`prazo ${urgencia(trabalho.prazo)}`}>{dataCurta(trabalho.prazo)}</span>
          )}
          {aReceber > 0 && <strong>{moeda(aReceber)}</strong>}
        </div>
      )}
    </Link>
  )

  if (!aoMover) return cartao
  return (
    <div ref={ref} className="cartao-linha">
      {cartao}
      <Seletor
        nome={`Mover ${trabalho.nome}`}
        icone={<ArrowRightLeft size={16} />}
        ativa={trabalho.status}
        aoTocar={(status) => aoMover(status as Status)}
        opcoes={STATUS.map((s) => ({ valor: s, rotulo: NOME_STATUS[s], status: s }))}
      />
    </div>
  )
}
