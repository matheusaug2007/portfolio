import { Check } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '../dados/Dados'
import type { Lembrete } from '../dados/tipos'
import { porExtenso } from '../lib/formatos'
import { textoDoPeriodo } from '../lib/periodo'
import { useAvisar } from './Avisos'
import { Expansivel } from './Expansivel'
import { FormularioLembrete } from './FormularioLembrete'

/** Um lembrete do dia: o círculo marca como feito e o texto abre a edição. */
export function LinhaLembrete({ lembrete }: { lembrete: Lembrete }) {
  const { trabalhos, tiposLembrete, atualizarLembrete, apagarLembrete, criarLembrete } = useDados()
  const avisar = useAvisar()
  const [editando, setEditando] = useState(false)

  const projeto = trabalhos.find((t) => t.id === lembrete.trabalho_id)?.nome
  const tipo = tiposLembrete.find((t) => t.id === lembrete.tipo_id)
  const periodo = lembrete.ultimo_dia ? textoDoPeriodo(lembrete.data, lembrete.ultimo_dia) : null
  const detalhe = [tipo?.nome, periodo, lembrete.horario, projeto].filter(Boolean).join(' · ')

  function apagar() {
    const { id, ...guardado } = lembrete
    apagarLembrete(id)
    avisar('Lembrete apagado', () => criarLembrete(guardado))
  }

  return (
    <>
      <div className={lembrete.feito ? 'lembrete feito' : 'lembrete'}>
        <button
          type="button"
          className="marcar"
          aria-label={`Feito: ${lembrete.titulo}`}
          aria-pressed={lembrete.feito}
          onClick={() => atualizarLembrete(lembrete.id, { feito: !lembrete.feito })}
        >
          <span>
            <Check size={16} />
          </span>
        </button>
        <button type="button" className="lembrete-texto" aria-expanded={editando} onClick={() => setEditando(!editando)}>
          <strong>{lembrete.titulo}</strong>
          {detalhe && (
            <small>
              {tipo && <i className="bolinha" style={{ background: tipo.cor }} />}
              {detalhe}
            </small>
          )}
          {lembrete.anotacao && <small>{lembrete.anotacao}</small>}
        </button>
      </div>

      <Expansivel aberto={editando}>
        <FormularioLembrete
          inicial={lembrete}
          aoApagar={apagar}
          aoSalvar={({ titulo, data, ultimo_dia, horario, anotacao, trabalho_id, tipo_id }) => {
            atualizarLembrete(lembrete.id, { titulo, data, ultimo_dia, horario, anotacao, trabalho_id, tipo_id })
            setEditando(false)
            avisar(data === lembrete.data || ultimo_dia ? 'Lembrete salvo' : `Lembrete movido para ${porExtenso(data)}`)
          }}
        />
      </Expansivel>
    </>
  )
}
