import { move } from '@dnd-kit/helpers'
import { DragDropProvider } from '@dnd-kit/react'
import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AbasPortfolio } from '../componentes/AbasPortfolio'
import { useAvisar } from '../componentes/Avisos'
import { Confirmar } from '../componentes/Confirmar'
import { LinhaTecnologia } from '../componentes/LinhaTecnologia'
import { Marca } from '../componentes/Marca'
import { SENSORES_ALCA } from '../lib/arraste'
import { usePerfil, type Tecnologia } from '../perfil/Perfil'

const MAXIMO = 40

export function TelaTecnologias() {
  const { carregado, falhou, recarregar, tecnologias, adicionarTecnologia, alternarTecnologia, removerTecnologia, ordenarTecnologias } =
    usePerfil()
  const avisar = useAvisar()
  const [nome, setNome] = useState('')
  const [remover, setRemover] = useState<Tecnologia | null>(null)

  function adicionar(evento: FormEvent) {
    evento.preventDefault()
    const novo = nome.trim()
    if (!novo) return
    if (tecnologias.some((t) => t.name.toLowerCase() === novo.toLowerCase())) {
      return avisar('Essa tecnologia já está na lista.', undefined, true)
    }
    adicionarTecnologia(novo)
    setNome('')
  }

  return (
    <>
      <header className="topo">
        <h1>Portfólio</h1>
      </header>
      <AbasPortfolio />

      {!carregado ? (
        falhou ? (
          <div className="vazio" role="alert">
            <h2>Não foi possível carregar</h2>
            <button type="button" className="botao" onClick={recarregar}>
              Tentar de novo
            </button>
          </div>
        ) : (
          <div className="espera" role="status" aria-label="Carregando">
            <Marca />
          </div>
        )
      ) : (
        <div className="lista-estreita">
          <form className="chips-novo" onSubmit={adicionar}>
            <input
              className="campo"
              placeholder="Nova tecnologia"
              aria-label="Nova tecnologia"
              maxLength={MAXIMO}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
            <button type="submit" className="redondo" aria-label="Adicionar tecnologia" disabled={!nome.trim()}>
              <Plus size={18} />
            </button>
          </form>

          {tecnologias.length === 0 ? (
            <p className="vazio-linha">Nenhuma tecnologia</p>
          ) : (
            <DragDropProvider
              sensors={SENSORES_ALCA}
              onDragEnd={(evento) => {
                if (evento.canceled) return
                ordenarTecnologias(move(tecnologias.map((t) => t.id), evento))
              }}
            >
              <ul className="tecs">
                {tecnologias.map((t, i) => (
                  <LinhaTecnologia
                    key={t.id}
                    tecnologia={t}
                    indice={i}
                    aoAlternar={() => alternarTecnologia(t.id)}
                    aoRemover={() => setRemover(t)}
                  />
                ))}
              </ul>
            </DragDropProvider>
          )}
        </div>
      )}

      <Confirmar
        aberto={remover !== null}
        titulo={`Remover “${remover?.name ?? ''}”?`}
        confirmar="Remover"
        cancelar="Cancelar"
        perigo
        aoConfirmar={() => {
          if (remover) removerTecnologia(remover.id)
          setRemover(null)
        }}
        aoCancelar={() => setRemover(null)}
      />
    </>
  )
}
