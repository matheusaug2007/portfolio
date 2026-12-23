import type { Session } from '@supabase/supabase-js'
import { MotionConfig } from 'motion/react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createHashRouter, Navigate, Outlet, RouterProvider } from 'react-router'
import { ProvedorAvisos } from './componentes/Avisos'
import { Casca } from './componentes/Casca'
import { Espera } from './componentes/Espera'
import { ProvedorDados } from './dados/Dados'
import './estilos.css'
import { marcarComoDono } from './lib/enderecos'
import { sair, supabase } from './lib/supabase'
import { ProvedorPerfil } from './perfil/Perfil'
import { ProvedorPortfolio } from './portfolio/Portfolio'
import { TelaCalendario } from './telas/Calendario'
import { Conta } from './telas/Conta'
import { TelaContas } from './telas/Contas'
import { Entrar } from './telas/Entrar'
import { FormularioProjeto } from './telas/FormularioProjeto'
import { Inicio } from './telas/Inicio'
import { Orcamento } from './telas/Orcamento'
import { Orcamentos } from './telas/Orcamentos'
import { TelaPortfolio } from './telas/Portfolio'
import { Projeto } from './telas/Projeto'
import { ProjetoPortfolio } from './telas/ProjetoPortfolio'
import { Projetos } from './telas/Projetos'
import { TelaSecoes } from './telas/Secoes'
import { TelaTecnologias } from './telas/Tecnologias'
import { TelaTextos } from './telas/Textos'
import { Visitas } from './telas/Visitas'

/** Confere o login. Sem sessão nada é montado nem buscado: só a tela de entrada. */
function Raiz() {
  // undefined: ainda conferindo se há uma sessão guardada.
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => {
      if (nova) marcarComoDono()
      setSessao(nova)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (sessao === undefined) return <Espera />
  if (!sessao) return <Entrar />

  return (
    <ProvedorAvisos>
      <ProvedorDados key={sessao.user.id}>
        <ProvedorPerfil>
          <ProvedorPortfolio>
            <Outlet />
          </ProvedorPortfolio>
        </ProvedorPerfil>
      </ProvedorDados>
    </ProvedorAvisos>
  )
}

// Roteador de dados: é o que permite avisar antes de sair de uma tela com alterações sem salvar.
const roteador = createHashRouter([
  {
    element: <Raiz />,
    children: [
      {
        element: <Casca sair={sair} />,
        children: [
          { index: true, element: <Inicio /> },
          { path: 'projetos', element: <Projetos /> },
          { path: 'calendario', element: <TelaCalendario /> },
          { path: 'contas', element: <TelaContas /> },
          { path: 'orcamentos', element: <Orcamentos /> },
          { path: 'orcamentos/:id', element: <Orcamento /> },
          { path: 'portfolio', element: <TelaPortfolio /> },
          { path: 'portfolio/textos', element: <TelaTextos /> },
          { path: 'portfolio/tecnologias', element: <TelaTecnologias /> },
          { path: 'portfolio/secoes', element: <TelaSecoes /> },
          { path: 'portfolio/:id', element: <ProjetoPortfolio /> },
          { path: 'visitas', element: <Visitas /> },
          { path: 'conta', element: <Conta /> },
          { path: 'novo', element: <FormularioProjeto key="novo" /> },
          { path: 'projeto/:id', element: <Projeto /> },
          { path: 'projeto/:id/editar', element: <FormularioProjeto key="editar" /> },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* "user": respeita o "reduzir movimento" do aparelho. */}
    <MotionConfig reducedMotion="user">
      {/* Sem transições: com elas o campo de busca, ligado ao endereço, perde letras. */}
      <RouterProvider router={roteador} useTransitions={false} />
    </MotionConfig>
  </StrictMode>,
)
