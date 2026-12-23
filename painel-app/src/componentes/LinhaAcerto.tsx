import { Check, MessageCircle, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '../dados/Dados'
import type { Acerto } from '../dados/tipos'
import { diasAte, moeda, porExtenso, quando, urgencia } from '../lib/formatos'
import { linkDeCobranca } from '../lib/whatsapp'
import { useAvisar } from './Avisos'
import { Expansivel } from './Expansivel'
import { FormularioAcerto } from './FormularioAcerto'

export const tituloDoAcerto = (acerto: Acerto) => (acerto.eu_devo ? `Devo a ${acerto.pessoa}` : `${acerto.pessoa} me deve`)

function textoDaData(iso: string) {
  const dias = diasAte(iso)
  if (dias < 0) return `Era para acertar ${quando(iso)}`
  return dias > 7 ? `Acertar até ${porExtenso(iso)}` : `Acertar ${quando(iso)}`
}

/** Um acerto com alguém: o círculo marca como acertado e o texto abre a edição. */
export function LinhaAcerto({ acerto }: { acerto: Acerto }) {
  const { alternarAcerto, atualizarAcerto, apagarAcerto, criarAcerto } = useDados()
  const avisar = useAvisar()
  const [editando, setEditando] = useState(false)

  function marcar() {
    alternarAcerto(acerto.id)
    avisar(acerto.acertado_em ? 'Acerto reaberto' : 'Acertado', () => alternarAcerto(acerto.id))
  }

  function apagar() {
    const { pessoa, valor, eu_devo, data, anotacao, telefone } = acerto
    apagarAcerto(acerto.id)
    avisar('Acerto apagado', () => criarAcerto({ pessoa, valor, eu_devo, data, anotacao, telefone }))
  }

  const cobranca = linkDeCobranca(acerto)
  const detalhe = acerto.acertado_em
    ? `Acertado em ${porExtenso(acerto.acertado_em)}`
    : acerto.data && textoDaData(acerto.data)

  return (
    <>
      <div className={acerto.acertado_em ? 'lembrete feito' : 'lembrete'}>
        <button
          type="button"
          className="marcar"
          aria-label={`Acertado: ${tituloDoAcerto(acerto)}`}
          aria-pressed={Boolean(acerto.acertado_em)}
          onClick={marcar}
        >
          <span>
            <Check size={16} />
          </span>
        </button>
        <button type="button" className="lembrete-texto" aria-expanded={editando} onClick={() => setEditando(!editando)}>
          <strong>{tituloDoAcerto(acerto)}</strong>
          {detalhe && (
            <small className={!acerto.acertado_em && acerto.data ? `prazo ${urgencia(acerto.data)}` : undefined}>
              {detalhe}
            </small>
          )}
          {acerto.anotacao && <small>{acerto.anotacao}</small>}
        </button>
        <strong className="minhas-valor">{moeda(acerto.valor)}</strong>
        {cobranca && (
          <a
            className="minhas-apagar minhas-cobrar"
            href={cobranca}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Cobrar ${acerto.pessoa} pelo WhatsApp`}
            title="Cobrar pelo WhatsApp"
          >
            <MessageCircle size={17} />
          </a>
        )}
        <button type="button" className="minhas-apagar" aria-label={`Apagar: ${tituloDoAcerto(acerto)}`} onClick={apagar}>
          <Trash2 size={17} />
        </button>
      </div>

      <Expansivel aberto={editando}>
        <FormularioAcerto
          inicial={acerto}
          aoApagar={apagar}
          aoSalvar={({ pessoa, valor, eu_devo, data, anotacao, telefone }) => {
            atualizarAcerto(acerto.id, { pessoa, valor, eu_devo, data, anotacao, telefone })
            setEditando(false)
            avisar('Acerto salvo')
          }}
        />
      </Expansivel>
    </>
  )
}
