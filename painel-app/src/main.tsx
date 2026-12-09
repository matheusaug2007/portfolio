import { MotionConfig } from 'motion/react'
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { ProvedorAvisos } from './componentes/Avisos'
import { Casca } from './componentes/Casca'
import { ProvedorDados } from './dados/Dados'
import './estilos.css'
import { TelaCalendario } from './telas/Calendario'
import { Conta } from './telas/Conta'
import { Entrar } from './telas/Entrar'
import { FormularioProjeto } from './telas/FormularioProjeto'
import { Inicio } from './telas/Inicio'
import { Projeto } from './telas/Projeto'
import { Projetos } from './telas/Projetos'

const CHAVE = 'painel-entrou'

function App() {
  const [entrou, setEntrou] = useState(() => sessionStorage.getItem(CHAVE) === 'sim')

  function mudarSessao(valor: boolean) {
    if (valor) sessionStorage.setItem(CHAVE, 'sim')
    else sessionStorage.removeItem(CHAVE)
    setEntrou(valor)
  }

  if (!entrou) return <Entrar entrar={() => mudarSessao(true)} />

  return (
    <ProvedorDados>
      <ProvedorAvisos>
        <Routes>
          <Route element={<Casca sair={() => mudarSessao(false)} />}>
            <Route index element={<Inicio />} />
            <Route path="projetos" element={<Projetos />} />
            <Route path="calendario" element={<TelaCalendario />} />
            <Route path="conta" element={<Conta />} />
            <Route path="novo" element={<FormularioProjeto key="novo" />} />
            <Route path="projeto/:id" element={<Projeto />} />
            <Route path="projeto/:id/editar" element={<FormularioProjeto key="editar" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ProvedorAvisos>
    </ProvedorDados>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Sem transições: com elas o campo de busca, ligado ao endereço, perde letras. */}
    <HashRouter useTransitions={false}>
      {/* "user": respeita o "reduzir movimento" do aparelho. */}
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </HashRouter>
  </StrictMode>,
)
