import { useSortable } from '@dnd-kit/react/sortable'
import { GripVertical, ImageOff, Link2, Pencil } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { enderecoDaImagem, enderecoSemProtocolo, type ProjetoVitrine } from '../portfolio/Portfolio'
import { Interruptor } from './Interruptor'

interface Props {
  projeto: ProjetoVitrine
  indice: number
  aoAlternar: (id: string) => void
  /** Entrada em sequência. Desligada depois do primeiro arraste, para não repetir. */
  animar: boolean
}

export function CartaoPortfolio({ projeto, indice, aoAlternar, animar }: Props) {
  // Só a alça arrasta: o resto do cartão abre o editor.
  const { ref, handleRef } = useSortable({ id: projeto.id, index: indice })
  const imagem = enderecoDaImagem(projeto.image_url)
  const editar = `/portfolio/${projeto.id}`
  const classes = ['vitrine-cartao', !projeto.visible && 'oculto', animar && 'entrando'].filter(Boolean).join(' ')

  return (
    <li ref={ref} className={classes} style={{ '--ordem': Math.min(indice, 8) } as CSSProperties}>
      <Link to={editar} className="vitrine-capa" aria-label={`Editar ${projeto.title}`} draggable={false}>
        {imagem ? (
          <img src={imagem} alt="" loading="lazy" draggable={false} />
        ) : (
          <span className="vitrine-sem-imagem">
            <ImageOff size={26} />
          </span>
        )}
      </Link>

      <button ref={handleRef} type="button" className="vitrine-alca" aria-label={`Arrastar ${projeto.title}`}>
        <GripVertical size={18} />
      </button>

      <div className="vitrine-corpo">
        <Link to={editar} className="vitrine-titulo" draggable={false}>
          <h2>{projeto.title}</h2>
        </Link>
        {projeto.url && (
          <span className="vitrine-host">
            <Link2 size={14} />
            {enderecoSemProtocolo(projeto.url)}
          </span>
        )}
        <div className="vitrine-rodape">
          <Interruptor
            ligado={projeto.visible}
            aoMudar={() => aoAlternar(projeto.id)}
            rotulo={`Visível no site: ${projeto.title}`}
            texto={projeto.visible ? 'No site' : 'Oculto'}
          />
          <Link to={editar} className="redondo" aria-label={`Editar ${projeto.title}`} draggable={false}>
            <Pencil size={16} />
          </Link>
        </div>
      </div>
    </li>
  )
}
