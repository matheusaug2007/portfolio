import { CalendarDays, ChartColumn, Globe, House, Inbox, Layers, PanelLeftClose, PanelLeftOpen, Plus, Wallet } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useDados } from '../dados/Dados'
import { MOLA_ABA } from '../lib/movimento'
import { enderecoDaFoto, usePerfil } from '../perfil/Perfil'
import { Marca } from './Marca'

const INICIO = { para: '/', nome: 'Início', Icone: House }
const PROJETOS = { para: '/projetos', nome: 'Projetos', Icone: Layers }
const ORCAMENTOS = { para: '/orcamentos', nome: 'Orçamentos', Icone: Inbox }
const CALENDARIO = { para: '/calendario', nome: 'Calendário', Icone: CalendarDays }
// No celular, Minhas contas abre pelo cartão no Início.
const CONTAS = { para: '/contas', nome: 'Minhas contas', Icone: Wallet }
// No celular a barra de baixo tem pouco espaço: as visitas abrem pelo Início, a Conta pela foto
// no alto do Início, e os orçamentos ficam dentro do Portfólio.
const VISITAS = { para: '/visitas', nome: 'Visitas', Icone: ChartColumn }
const PORTFOLIO = { para: '/portfolio', nome: 'Portfólio', Icone: Globe }

// O aparelho lembra se o menu ficou recolhido.
const CHAVE_MENU = 'painel-menu-recolhido'

export function Casca({ sair }: { sair: () => void }) {
  const { pathname } = useLocation()
  // No portfólio, só o editor de projeto é formulário: as abas mantêm a barra de baixo.
  const editorDoPortfolio = /^\/portfolio\/(?!textos$|tecnologias$|secoes$)/.test(pathname)
  const noFormulario = pathname === '/novo' || pathname.endsWith('/editar') || editorDoPortfolio

  const [recolhido, setRecolhido] = useState(() => localStorage.getItem(CHAVE_MENU) === 'sim')
  function alternarMenu() {
    localStorage.setItem(CHAVE_MENU, recolhido ? 'nao' : 'sim')
    setRecolhido(!recolhido)
  }

  const { pedidos } = useDados()
  const novos = pedidos.filter((p) => p.situacao === 'novo').length
  // Bolinha com a quantidade de orçamentos ainda não vistos.
  const bolinha = novos > 0 && <span className="aviso-novos" aria-label={`${novos} novos`}>{novos}</span>
  const aviso = (para: string) => para === ORCAMENTOS.para && bolinha
  const noPortfolio = /^\/(portfolio|orcamentos)(\/|$)/.test(pathname)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // O destaque desliza até a tela escolhida (adaptado do Continuous Tabs).
  const indicador = (nome: string) => <motion.span layoutId={nome} className={nome} transition={MOLA_ABA} />

  const naLateral = ({ para, nome, Icone }: typeof INICIO) => (
    <NavLink key={para} to={para} end={para === '/'} title={recolhido ? nome : undefined}>
      {({ isActive }) => (
        <>
          {isActive && indicador('lateral-ativo')}
          <Icone size={18} /> <span className="lateral-texto">{nome}</span>
          {aviso(para)}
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
    <div className={recolhido ? 'casca casca-recolhida' : 'casca'}>
      {/* layoutRoot: a navegação fica parada enquanto a página rola. */}
      <motion.aside layoutRoot className="lateral">
        <div className="lateral-topo">
          <Link to="/" className="lateral-marca">
            <Marca />
            <span className="lateral-texto">Painel</span>
          </Link>
          <button
            type="button"
            className="lateral-recolher"
            aria-label={recolhido ? 'Abrir menu' : 'Recolher menu'}
            title={recolhido ? 'Abrir menu' : 'Recolher menu'}
            aria-expanded={!recolhido}
            onClick={alternarMenu}
          >
            {recolhido ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <nav aria-label="Principal">{[INICIO, PROJETOS, ORCAMENTOS, CALENDARIO, CONTAS, VISITAS, PORTFOLIO].map(naLateral)}</nav>
        <Link to="/novo" className="botao" title={recolhido ? 'Novo projeto' : undefined}>
          <Plus size={18} /> <span className="lateral-texto">Novo projeto</span>
        </Link>
        <NavLink to="/conta" className="lateral-conta" title={recolhido ? 'Conta' : undefined}>
          {({ isActive }) => (
            <>
              {isActive && indicador('lateral-ativo')}
              {foto} <span className="lateral-texto">Conta</span>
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
          {/* Com orçamento novo, o Portfólio já abre nele. */}
          <Link
            to={novos > 0 ? ORCAMENTOS.para : PORTFOLIO.para}
            className={noPortfolio ? 'active' : undefined}
            aria-current={noPortfolio ? 'page' : undefined}
          >
            {noPortfolio && indicador('barra-ativo')}
            <PORTFOLIO.Icone size={22} />
            {PORTFOLIO.nome}
            {bolinha}
          </Link>
          {naBarra(CALENDARIO)}
        </motion.nav>
      )}
    </div>
  )
}
