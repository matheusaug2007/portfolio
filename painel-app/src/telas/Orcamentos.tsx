import { motion } from 'motion/react'
import { Link, useSearchParams } from 'react-router'
import { Abas } from '../componentes/Abas'
import { useDados } from '../dados/Dados'
import { SITUACOES, type Situacao } from '../dados/tipos'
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

  return (
    <>
      <header className="topo">
        <h1>Orçamentos</h1>
      </header>

      <Abas
        nome="Situação"
        ativa={ver}
        aoTocar={(valor) => setBusca(valor === 'novo' ? {} : { ver: valor }, { replace: true })}
        abas={SITUACOES.map((s) => ({
          valor: s,
          rotulo: PLURAL[s],
          quantidade: pedidos.filter((p) => p.situacao === s).length,
        }))}
      />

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
