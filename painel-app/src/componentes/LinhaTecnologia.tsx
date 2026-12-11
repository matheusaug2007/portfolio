import { useSortable } from '@dnd-kit/react/sortable'
import { GripVertical, Trash2 } from 'lucide-react'
import type { Tecnologia } from '../perfil/Perfil'
import { Interruptor } from './Interruptor'

interface Props {
  tecnologia: Tecnologia
  indice: number
  aoAlternar: () => void
  aoRemover: () => void
}

export function LinhaTecnologia({ tecnologia, indice, aoAlternar, aoRemover }: Props) {
  // Só a alça arrasta.
  const { ref, handleRef } = useSortable({ id: tecnologia.id, index: indice })

  return (
    <li ref={ref} className={tecnologia.visible ? 'tec' : 'tec oculta'}>
      <button ref={handleRef} type="button" className="tec-alca" aria-label={`Arrastar ${tecnologia.name}`}>
        <GripVertical size={18} />
      </button>
      <span className="tec-nome">{tecnologia.name}</span>
      <Interruptor ligado={tecnologia.visible} aoMudar={aoAlternar} rotulo={`Visível no site: ${tecnologia.name}`} />
      <button type="button" className="tec-remover" aria-label={`Remover ${tecnologia.name}`} onClick={aoRemover}>
        <Trash2 size={17} />
      </button>
    </li>
  )
}
