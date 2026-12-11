import { LayoutGroup, motion } from 'motion/react'
import { NavLink } from 'react-router'
import { MOLA_ABA } from '../lib/movimento'

const ABAS = [
  { para: '/portfolio', nome: 'Projetos' },
  { para: '/portfolio/textos', nome: 'Textos' },
  { para: '/portfolio/tecnologias', nome: 'Tecnologias' },
  { para: '/portfolio/secoes', nome: 'Seções' },
]

/** As partes do portfólio, com o mesmo indicador deslizante das abas de status. */
export function AbasPortfolio() {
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
