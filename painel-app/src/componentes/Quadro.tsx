import { CollisionPriority } from '@dnd-kit/abstract'
import { move } from '@dnd-kit/helpers'
import { DragDropProvider, useDroppable } from '@dnd-kit/react'
import { useRef, useState, type ReactNode } from 'react'
import { PLURAL_STATUS, STATUS, type Status, type Trabalho } from '../dados/tipos'
import { SENSORES } from '../lib/arraste'
import { CartaoProjeto } from './CartaoProjeto'

type Colunas = Record<Status, string[]>

interface Props {
  trabalhos: Trabalho[]
  aReceber: (id: string) => number
  /** `ids` é a nova ordem. `mudou` só vem quando o cartão trocou de coluna. */
  aoSoltar: (ids: string[], mudou?: { trabalho: Trabalho; status: Status }) => void
}

export function Quadro({ trabalhos, aReceber, aoSoltar }: Props) {
  const colunas = Object.fromEntries(
    STATUS.map((s) => [s, trabalhos.filter((t) => t.status === s).map((t) => t.id)]),
  ) as Colunas

  // Durante o arraste as colunas são um rascunho, gravado só ao soltar.
  const [rascunho, setRascunho] = useState<Colunas | null>(null)
  const atual = useRef(colunas)
  const [animar, setAnimar] = useState(true)

  return (
    <DragDropProvider
      sensors={SENSORES}
      onDragStart={() => {
        setAnimar(false)
        atual.current = colunas
        setRascunho(colunas)
      }}
      onDragOver={(evento) => {
        atual.current = move(atual.current, evento)
        setRascunho(atual.current)
      }}
      onDragEnd={(evento) => {
        setRascunho(null)
        if (evento.canceled) return
        const trabalho = trabalhos.find((t) => t.id === evento.operation.source?.id)
        if (!trabalho) return
        const status = STATUS.find((s) => atual.current[s].includes(trabalho.id))!
        aoSoltar(
          STATUS.flatMap((s) => atual.current[s]),
          status === trabalho.status ? undefined : { trabalho, status },
        )
      }}
    >
      <div className="quadro">
        {STATUS.map((status) => {
          const ids = (rascunho ?? colunas)[status]
          return (
            <Coluna key={status} status={status} quantidade={ids.length}>
              {ids.map((id, i) => (
                <CartaoProjeto
                  key={id}
                  trabalho={trabalhos.find((t) => t.id === id)!}
                  aReceber={aReceber(id)}
                  indice={i}
                  coluna={status}
                  animar={animar}
                />
              ))}
            </Coluna>
          )
        })}
      </div>
    </DragDropProvider>
  )
}

function Coluna({ status, quantidade, children }: { status: Status; quantidade: number; children: ReactNode }) {
  // A coluna inteira aceita o cartão, mesmo vazia, mas os cartões dentro dela têm preferência.
  const { ref } = useDroppable({
    id: status,
    type: 'coluna',
    accept: 'cartao',
    collisionPriority: CollisionPriority.Low,
  })

  return (
    <section ref={ref} className="coluna" aria-label={PLURAL_STATUS[status]}>
      <h2>
        <span className={`ponto ${status}`} />
        {PLURAL_STATUS[status]}
        <small>{quantidade}</small>
      </h2>
      <div className="coluna-lista">{children}</div>
    </section>
  )
}
