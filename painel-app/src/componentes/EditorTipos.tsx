import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '../dados/Dados'
import type { TipoLembrete } from '../dados/tipos'
import { CORES } from '../lib/tiposLembrete'
import { Confirmar } from './Confirmar'
import { Expansivel } from './Expansivel'

/** Renomear, trocar a cor, apagar e criar os tipos de lembrete. */
export function EditorTipos() {
  const { tiposLembrete, criarTipo, apagarTipo } = useDados()
  // De qual tipo a paleta está aberta.
  const [aberto, setAberto] = useState<string | null>(null)
  const [apagando, setApagando] = useState<TipoLembrete | null>(null)

  function novo() {
    // A primeira cor que ainda não está em uso.
    const livre = CORES.find(([cor]) => !tiposLembrete.some((t) => t.cor === cor))
    setAberto(criarTipo('Novo tipo', (livre ?? CORES[0])[0]))
  }

  return (
    <div className="tipos">
      <p className="vazio-linha">Toque na bolinha para trocar a cor e no nome para renomear.</p>
      <ul>
        {tiposLembrete.map((tipo) => (
          <li key={tipo.id}>
            <LinhaTipo
              tipo={tipo}
              aberto={aberto === tipo.id}
              aoAbrir={() => setAberto(aberto === tipo.id ? null : tipo.id)}
              aoApagar={() => setApagando(tipo)}
            />
          </li>
        ))}
      </ul>
      <button type="button" className="botao botao-contorno" onClick={novo}>
        <Plus size={18} /> Criar novo tipo
      </button>
      <p className="vazio-linha">Prazo e Cobrança vêm dos projetos: dá para trocar nome e cor, mas não apagar.</p>

      <Confirmar
        aberto={apagando !== null}
        titulo={`Apagar o tipo "${apagando?.nome ?? ''}"? Os lembretes continuam, sem tipo.`}
        confirmar="Apagar"
        cancelar="Cancelar"
        perigo
        aoConfirmar={() => {
          if (apagando) apagarTipo(apagando.id)
          setApagando(null)
        }}
        aoCancelar={() => setApagando(null)}
      />
    </div>
  )
}

interface Props {
  tipo: TipoLembrete
  aberto: boolean
  aoAbrir: () => void
  aoApagar: () => void
}

function LinhaTipo({ tipo, aberto, aoAbrir, aoApagar }: Props) {
  const { atualizarTipo } = useDados()
  // O nome só é gravado ao sair do campo; null: não está sendo editado.
  const [rascunho, setRascunho] = useState<string | null>(null)

  function gravarNome() {
    const nome = rascunho?.trim()
    if (nome && nome !== tipo.nome) atualizarTipo(tipo.id, { nome })
    setRascunho(null)
  }

  return (
    <>
      <div className="tipo-linha">
        <button
          type="button"
          className="cor"
          style={{ background: tipo.cor }}
          aria-label={`Cor de ${tipo.nome}`}
          aria-expanded={aberto}
          onClick={aoAbrir}
        />
        <input
          className="campo"
          aria-label="Nome do tipo"
          maxLength={30}
          value={rascunho ?? tipo.nome}
          onChange={(e) => setRascunho(e.target.value)}
          onBlur={gravarNome}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        {!tipo.chave && (
          <button type="button" className="redondo" aria-label={`Apagar ${tipo.nome}`} onClick={aoApagar}>
            <X size={16} />
          </button>
        )}
      </div>
      <Expansivel aberto={aberto}>
        <div className="paleta" role="group" aria-label={`Cores para ${tipo.nome}`}>
          {CORES.map(([cor, nome]) => (
            <button
              key={cor}
              type="button"
              className="cor"
              style={{ background: cor }}
              aria-label={nome}
              aria-pressed={tipo.cor === cor}
              onClick={() => atualizarTipo(tipo.id, { cor })}
            />
          ))}
        </div>
      </Expansivel>
    </>
  )
}
