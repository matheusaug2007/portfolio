import { move } from '@dnd-kit/helpers'
import { DragDropProvider } from '@dnd-kit/react'
import { useState } from 'react'
import type { Status, Trabalho } from '../dados/tipos'
import { SENSORES } from '../lib/arraste'
import { CartaoProjeto } from './CartaoProjeto'

interface Props {
  trabalhos: Trabalho[]
  aReceber: (id: string) => number
  aoOrdenar: (ids: string[]) => void
  /** Só no celular: cartões curtos, com um botão para trocar o status. */
  aoMover?: (trabalho: Trabalho, status: Status) => void
}

export function Grade({ trabalhos, aReceber, aoOrdenar, aoMover }: Props) {
  const [animar, setAnimar] = useState(true)

  return (
    <DragDropProvider
      sensors={SENSORES}
      onDragStart={() => setAnimar(false)}
      onDragEnd={(evento) => {
        if (evento.canceled) return
        aoOrdenar(move(trabalhos.map((t) => t.id), evento))
      }}
    >
      <div className={aoMover ? 'grade grade-curta' : 'grade'}>
        {trabalhos.map((t, i) => (
          <CartaoProjeto
            key={t.id}
            trabalho={t}
            aReceber={aReceber(t.id)}
            indice={i}
            animar={animar}
            aoMover={aoMover && ((status) => aoMover(t, status))}
          />
        ))}
      </div>
    </DragDropProvider>
  )
}
