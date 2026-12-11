import { move } from '@dnd-kit/helpers'
import { DragDropProvider } from '@dnd-kit/react'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { AbasPortfolio } from '../componentes/AbasPortfolio'
import { CartaoPortfolio } from '../componentes/CartaoPortfolio'
import { Marca } from '../componentes/Marca'
import { SENSORES_ALCA } from '../lib/arraste'
import { usePortfolio } from '../portfolio/Portfolio'

export function TelaPortfolio() {
  const { carregado, falhou, projetos, recarregar, alternarVisivel, reordenar } = usePortfolio()
  const [animar, setAnimar] = useState(true)

  return (
    <>
      <header className="topo">
        <h1>Portfólio</h1>
        <Link to="/portfolio/novo" className="botao botao-pequeno">
          <Plus size={18} /> Novo
        </Link>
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
      ) : projetos.length === 0 ? (
        <div className="vazio">
          <h2>Nenhum projeto no portfólio</h2>
          <Link to="/portfolio/novo" className="botao">
            Novo projeto
          </Link>
        </div>
      ) : (
        <DragDropProvider
          sensors={SENSORES_ALCA}
          onDragStart={() => setAnimar(false)}
          onDragEnd={(evento) => {
            if (evento.canceled) return
            reordenar(move(projetos.map((p) => p.id), evento))
          }}
        >
          <ul className="vitrine-grade">
            {projetos.map((projeto, i) => (
              <CartaoPortfolio key={projeto.id} projeto={projeto} indice={i} aoAlternar={alternarVisivel} animar={animar} />
            ))}
          </ul>
        </DragDropProvider>
      )}
    </>
  )
}
