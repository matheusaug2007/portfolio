import type { Session } from '@supabase/supabase-js'
import { MotionConfig } from 'motion/react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { ProvedorAvisos } from './componentes/Avisos'
import { Casca } from './componentes/Casca'
import { Espera } from './componentes/Espera'
import { ProvedorDados } from './dados/Dados'
import './estilos.css'
import { sair, supabase } from './lib/supabase'
import { TelaCalendario } from './telas/Calendario'
import { Conta } from './telas/Conta'
import { Entrar } from './telas/Entrar'
import { FormularioProjeto } from './telas/FormularioProjeto'
import { Inicio } from './telas/Inicio'
import { Projeto } from './telas/Projeto'
import { Projetos } from './telas/Projetos'

function App() {
  // undefined: ainda conferindo se há uma sessão guardada.
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => setSessao(nova))
    return () => data.subscription.unsubscribe()
  }, [])

  if (sessao === undefined) return <Espera />
  // Sem sessão nada é montado nem buscado: só a tela de entrada.
  if (!sessao) return <Entrar />

  return (
    <ProvedorAvisos>
      <ProvedorDados key={sessao.user.id}>
        <Routes>
          <Route element={<Casca sair={sair} />}>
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
      </ProvedorDados>
    </ProvedorAvisos>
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
