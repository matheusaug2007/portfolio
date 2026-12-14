import { motion } from 'motion/react'
import { Link, useSearchParams } from 'react-router'
import { Abas } from '../componentes/Abas'
import { AbasPortfolio } from '../componentes/AbasPortfolio'
import { Seletor } from '../componentes/Seletor'
import { useDados } from '../dados/Dados'
import { SITUACOES, type Situacao } from '../dados/tipos'
import { useCelular } from '../lib/celular'
import { diaDoPedido } from '../lib/formatos'
import { entrada } from '../lib/movimento'

const PLURAL: Record<Situacao, string> = {
  novo: 'Novos',
  conversando: 'Conversando',
  fechado: 'Fechados',
  descartado: 'Descartados',
}

export function Orcamentos() {
  const { pedidos } = useDados()
  const [busca, setBusca] = useSearchParams()
  const ver = SITUACOES.find((s) => s === busca.get('ver')) ?? 'novo'
  const lista = pedidos.filter((p) => p.situacao === ver)
  const celular = useCelular()

  const situacoes = SITUACOES.map((s) => ({
    valor: s,
    rotulo: PLURAL[s],
    quantidade: pedidos.filter((p) => p.situacao === s).length,
  }))
  const verSituacao = (valor: string) => setBusca(valor === 'novo' ? {} : { ver: valor }, { replace: true })

  return (
    <>
      <header className="topo">
        {/* No celular os orçamentos fazem parte do Portfólio. */}
        <h1>{celular ? 'Portfólio' : 'Orçamentos'}</h1>
      </header>

      {celular ? (
        <AbasPortfolio>
          <Seletor nome="Situação" ativa={ver} aoTocar={verSituacao} opcoes={situacoes} />
        </AbasPortfolio>
      ) : (
        <Abas nome="Situação" ativa={ver} aoTocar={verSituacao} abas={situacoes} />
      )}

      {lista.length === 0 && <p className="vazio-linha pedidos-vazio">Nenhum orçamento aqui</p>}

      <ul className="pedidos">
        {lista.map((pedido, i) => (
          <motion.li key={pedido.id} variants={entrada} custom={i} initial="fora" animate="dentro">
            <Link to={`/orcamentos/${pedido.id}`}>
              <strong>{pedido.nome}</strong>
              <time dateTime={pedido.recebido_em}>{diaDoPedido(pedido.recebido_em)}</time>
              <p>{pedido.mensagem}</p>
            </Link>
          </motion.li>
        ))}
      </ul>
    </>
  )
}
