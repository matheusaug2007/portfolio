import { LayoutGroup, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { useDados } from '../dados/Dados'
import { useCelular } from '../lib/celular'
import { MOLA_ABA } from '../lib/movimento'
import { Seletor } from './Seletor'

const ABAS = [
  { para: '/portfolio', nome: 'Projetos' },
  { para: '/portfolio/textos', nome: 'Textos' },
  { para: '/portfolio/tecnologias', nome: 'Tecnologias' },
  { para: '/portfolio/secoes', nome: 'Seções' },
]

/**
 * As partes do portfólio. No computador, abas com o mesmo indicador deslizante das de status.
 * No celular, um botão que abre a lista, onde os orçamentos também entram; `children` fica ao lado.
 */
export function AbasPortfolio({ children }: { children?: ReactNode }) {
  const celular = useCelular()
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const { pedidos } = useDados()

  if (celular) {
    const novos = pedidos.filter((p) => p.situacao === 'novo').length
    return (
      <div className="seletores">
        <Seletor
          nome="Parte do portfólio"
          ativa={pathname}
          aoTocar={(para) => navegar(para)}
          opcoes={[
            { valor: '/orcamentos', rotulo: 'Orçamentos', quantidade: novos || undefined },
            ...ABAS.map((aba) => ({ valor: aba.para, rotulo: aba.nome })),
          ]}
        />
        {children}
      </div>
    )
  }

  return (
    <LayoutGroup id="abas-portfolio">
      <nav className="abas abas-portfolio" aria-label="Partes do portfólio">
        {ABAS.map((aba) => (
          <NavLink key={aba.para} to={aba.para} end>
            {({ isActive }) => (
              <>
                {aba.nome}
                {isActive && <motion.span layoutId="aba-portfolio" className="aba-indicador" transition={MOLA_ABA} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </LayoutGroup>
  )
}
