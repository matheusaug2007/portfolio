import { CalendarDays, Globe, House, Layers, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { MOLA_ABA } from '../lib/movimento'
import { enderecoDaFoto, usePerfil } from '../perfil/Perfil'
import { Marca } from './Marca'

const INICIO = { para: '/', nome: 'Início', Icone: House }
const PROJETOS = { para: '/projetos', nome: 'Projetos', Icone: Layers }
const CALENDARIO = { para: '/calendario', nome: 'Calendário', Icone: CalendarDays }
// No celular a barra de baixo já está cheia: o portfólio abre pela Conta.
const PORTFOLIO = { para: '/portfolio', nome: 'Portfólio', Icone: Globe }

export function Casca({ sair }: { sair: () => void }) {
  const { pathname } = useLocation()
  // No portfólio, só o editor de projeto é formulário: as abas mantêm a barra de baixo.
  const editorDoPortfolio = /^\/portfolio\/(?!textos$|tecnologias$|secoes$)/.test(pathname)
  const noFormulario = pathname === '/novo' || pathname.endsWith('/editar') || editorDoPortfolio

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // O destaque desliza até a tela escolhida (adaptado do Continuous Tabs).
  const indicador = (nome: string) => <motion.span layoutId={nome} className={nome} transition={MOLA_ABA} />

  const naLateral = ({ para, nome, Icone }: typeof INICIO) => (
    <NavLink key={para} to={para} end={para === '/'}>
      {({ isActive }) => (
        <>
          {isActive && indicador('lateral-ativo')}
          <Icone size={18} /> {nome}
        </>
      )}
    </NavLink>
  )

  const naBarra = ({ para, nome, Icone }: typeof INICIO) => (
    <NavLink to={para} end={para === '/'}>
      {({ isActive }) => (
        <>
          {isActive && indicador('barra-ativo')}
          <Icone size={22} />
          {nome}
        </>
      )}
    </NavLink>
  )

  const { perfil } = usePerfil()
  const foto = perfil?.foto ? (
    <img className="avatar" src={enderecoDaFoto(perfil.foto)} alt="" width="24" height="24" />
  ) : (
    <span className="avatar avatar-vazio" aria-hidden="true" />
  )

  return (
    <div className="casca">
      {/* layoutRoot: a navegação fica parada enquanto a página rola. */}
      <motion.aside layoutRoot className="lateral">
        <Link to="/" className="lateral-marca">
          <Marca />
          Painel
        </Link>
        <nav aria-label="Principal">{[INICIO, PROJETOS, CALENDARIO, PORTFOLIO].map(naLateral)}</nav>
        <Link to="/novo" className="botao">
          <Plus size={18} /> Novo projeto
        </Link>
        <NavLink to="/conta" className="lateral-conta">
          {({ isActive }) => (
            <>
              {isActive && indicador('lateral-ativo')}
              {foto} Conta
            </>
          )}
        </NavLink>
      </motion.aside>

      <main className={noFormulario ? 'conteudo conteudo-formulario' : 'conteudo'}>
        {/* Só opacidade: um transform aqui soltaria a barra fixa de salvar. */}
        <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
          <Outlet context={{ sair }} />
        </motion.div>
      </main>

      {!noFormulario && (
        <motion.nav layoutRoot className="barra" aria-label="Principal">
          {naBarra(INICIO)}
          {naBarra(PROJETOS)}
          <Link to="/novo" className="barra-novo" aria-label="Novo projeto">
            <Plus size={26} />
          </Link>
          {naBarra(CALENDARIO)}
          <NavLink to="/conta">
            {({ isActive }) => (
              <>
                {isActive && indicador('barra-ativo')}
                {foto}
                Conta
              </>
            )}
          </NavLink>
        </motion.nav>
      )}
    </div>
  )
}
