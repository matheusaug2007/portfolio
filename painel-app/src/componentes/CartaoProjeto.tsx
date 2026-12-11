import { useSortable } from '@dnd-kit/react/sortable'
import { CornerDownRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { NOME_STATUS, NOME_TIPO, type Trabalho } from '../dados/tipos'
import { dataCurta, moeda, urgencia } from '../lib/formatos'
import { Icone } from './Icone'
import { SeloSite } from './Manutencao'

interface Props {
  trabalho: Trabalho
  aReceber: number
  /** Posição na grade ou na coluna. */
  indice: number
  /** Só no quadro: a coluna onde o cartão está. */
  coluna?: string
  /** Entrada em sequência. Desligada depois do primeiro arraste, para não repetir. */
  animar: boolean
}

export function CartaoProjeto({ trabalho, aReceber, indice, coluna, animar }: Props) {
  // O próprio link é o que se arrasta: um toque abre, segurar ou puxar move.
  const { ref } = useSortable({
    id: trabalho.id,
    index: indice,
    group: coluna,
    type: 'cartao',
    accept: 'cartao',
  })
  const emAberto = trabalho.status === 'ativo' || trabalho.status === 'pausado'
  const classes = ['cartao', coluna && 'cartao-quadro', animar && 'entrando'].filter(Boolean).join(' ')

  return (
    <Link
      ref={ref}
      to={`/projeto/${trabalho.id}`}
      className={classes}
      style={{ '--ordem': Math.min(indice, 8) } as CSSProperties}
      draggable={false}
    >
      <div className="cartao-topo">
        <Icone trabalho={trabalho} />
        {coluna ? (
          <h2>{trabalho.nome}</h2>
        ) : (
          <span className="situacao">
            <span className={`ponto ${trabalho.status}`} />
            {NOME_STATUS[trabalho.status]}
          </span>
        )}
        <SeloSite trabalho={trabalho} />
      </div>

      {!coluna && <h2>{trabalho.nome}</h2>}

      {!coluna && trabalho.tipos.length > 0 && (
        <ul className="etiquetas">
          {trabalho.tipos.map((tipo) => (
            <li key={tipo}>{NOME_TIPO[tipo]}</li>
          ))}
        </ul>
      )}

      {emAberto && trabalho.proximo_passo && (
        <p className="cartao-passo">
          <CornerDownRight size={16} aria-label="Próximo passo" />
          {trabalho.proximo_passo}
        </p>
      )}

      {((emAberto && trabalho.prazo) || aReceber > 0) && (
        <div className="cartao-rodape">
          {emAberto && trabalho.prazo && (
            <span className={`prazo ${urgencia(trabalho.prazo)}`}>{dataCurta(trabalho.prazo)}</span>
          )}
          {aReceber > 0 && <strong>{moeda(aReceber)}</strong>}
        </div>
      )}
    </Link>
  )
}
