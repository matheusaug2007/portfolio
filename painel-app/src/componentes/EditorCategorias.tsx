import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '../dados/Dados'
import type { Categoria } from '../dados/tipos'
import { CORES } from '../lib/tiposLembrete'
import { Confirmar } from './Confirmar'
import { Expansivel } from './Expansivel'

/** Criar, renomear, trocar a cor e apagar as categorias das contas (o mesmo jeito dos tipos do Calendário). */
export function EditorCategorias() {
  const { categorias, criarCategoria, apagarCategoria } = useDados()
  // De qual categoria a paleta está aberta.
  const [aberta, setAberta] = useState<string | null>(null)
  const [apagando, setApagando] = useState<Categoria | null>(null)

  function nova() {
    // A primeira cor que ainda não está em uso.
    const livre = CORES.find(([cor]) => !categorias.some((c) => c.cor === cor))
    setAberta(criarCategoria('Nova categoria', (livre ?? CORES[0])[0]))
  }

  return (
    <div className="tipos">
      <p className="vazio-linha">Toque na bolinha para trocar a cor e no nome para renomear.</p>
      <ul>
        {categorias.map((categoria) => (
          <li key={categoria.id}>
            <LinhaCategoria
              categoria={categoria}
              aberta={aberta === categoria.id}
              aoAbrir={() => setAberta(aberta === categoria.id ? null : categoria.id)}
              aoApagar={() => setApagando(categoria)}
            />
          </li>
        ))}
      </ul>
      <button type="button" className="botao botao-contorno" onClick={nova}>
        <Plus size={18} /> Criar nova categoria
      </button>

      <Confirmar
        aberto={apagando !== null}
        titulo={`Apagar a categoria "${apagando?.nome ?? ''}"? As contas continuam, sem categoria.`}
        confirmar="Apagar"
        cancelar="Cancelar"
        perigo
        aoConfirmar={() => {
          if (apagando) apagarCategoria(apagando.id)
          setApagando(null)
        }}
        aoCancelar={() => setApagando(null)}
      />
    </div>
  )
}

interface Props {
  categoria: Categoria
  aberta: boolean
  aoAbrir: () => void
  aoApagar: () => void
}

function LinhaCategoria({ categoria, aberta, aoAbrir, aoApagar }: Props) {
  const { atualizarCategoria } = useDados()
  // O nome só é gravado ao sair do campo; null: não está sendo editado.
  const [rascunho, setRascunho] = useState<string | null>(null)

  function gravarNome() {
    const nome = rascunho?.trim()
    if (nome && nome !== categoria.nome) atualizarCategoria(categoria.id, { nome })
    setRascunho(null)
  }

  return (
    <>
      <div className="tipo-linha">
        <button
          type="button"
          className="cor"
          style={{ background: categoria.cor }}
          aria-label={`Cor de ${categoria.nome}`}
          aria-expanded={aberta}
          onClick={aoAbrir}
        />
        <input
          className="campo"
          aria-label="Nome da categoria"
          maxLength={30}
          value={rascunho ?? categoria.nome}
          onChange={(e) => setRascunho(e.target.value)}
          onBlur={gravarNome}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <button type="button" className="redondo" aria-label={`Apagar ${categoria.nome}`} onClick={aoApagar}>
          <X size={16} />
        </button>
      </div>
      <Expansivel aberto={aberta}>
        <div className="paleta" role="group" aria-label={`Cores para ${categoria.nome}`}>
          {CORES.map(([cor, nome]) => (
            <button
              key={cor}
              type="button"
              className="cor"
              style={{ background: cor }}
              aria-label={nome}
              aria-pressed={categoria.cor === cor}
              onClick={() => atualizarCategoria(categoria.id, { cor })}
            />
          ))}
        </div>
      </Expansivel>
    </>
  )
}
