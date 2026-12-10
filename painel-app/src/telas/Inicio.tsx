import { Globe } from 'lucide-react'
import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { LinhaAgenda } from '../componentes/LinhaAgenda'
import { Numero } from '../componentes/Numero'
import { useDados } from '../dados/Dados'
import { agrupar, montarAgenda, type Item } from '../lib/agenda'
import { moeda, quando, urgencia } from '../lib/formatos'
import { entrada } from '../lib/movimento'

const NUMEROS = [
  { status: 'ativo', nome: 'Ativos' },
  { status: 'pausado', nome: 'Pausados' },
  { status: 'finalizado', nome: 'Finalizados' },
] as const

export function Inicio() {
  const { trabalhos, cobrancas, verificacoes } = useDados()
  // Projeto com o monitoramento desligado fica de fora, mesmo com um erro antigo gravado.
  const foraDoAr = trabalhos.flatMap((trabalho) => {
    const site = verificacoes.find((v) => v.trabalho_id === trabalho.id && v.tipo === 'site')
    return trabalho.monitorar && site?.estado === 'erro' ? [{ trabalho, detalhe: site.detalhe }] : []
  })

  // O mais urgente vira o destaque e não se repete na agenda.
  const [destaque, ...resto] = montarAgenda(trabalhos, cobrancas)
  const total = cobrancas.filter((c) => !c.pago_em).reduce((soma, c) => soma + c.valor, 0)
  const totalTexto = moeda(total)

  return (
    <>
      <header className="topo">
        <h1>Início</h1>
      </header>

      {destaque && <Destaque item={destaque} />}

      <div className="numeros">
        {NUMEROS.map(({ status, nome }) => (
          <Link key={status} to={`/projetos?status=${status}`}>
            <span>
              <span className={`ponto ${status}`} />
              {nome}
            </span>
            <strong>
              <Numero texto={String(trabalhos.filter((t) => t.status === status).length)} />
            </strong>
          </Link>
        ))}
        <Link to="/projetos?receber=1">
          <span>A receber</span>
          <strong style={{ '--letras': totalTexto.length } as CSSProperties}>
            <Numero texto={totalTexto} />
          </strong>
        </Link>
      </div>

      {foraDoAr.length > 0 && (
        <section className="agenda">
          <h2 className="prazo atrasado">Site fora do ar</h2>
          <ul>
            {foraDoAr.map(({ trabalho, detalhe }, indice) => (
              <motion.li key={trabalho.id} variants={entrada} custom={indice} initial="fora" animate="dentro">
                <Link to={`/projeto/${trabalho.id}`} className="item item-passo">
                  <span className="item-data">
                    <span className="ponto erro" />
                  </span>
                  <Globe size={16} aria-hidden />
                  <strong className="item-projeto">{trabalho.nome}</strong>
                  <span className="item-texto">{detalhe}</span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </section>
      )}

      {!destaque && <p className="vazio-linha">Nada pendente</p>}

      {agrupar(resto).map((grupo) => (
        <section key={grupo.nome} className="agenda">
          <h2 className={grupo.nome === 'Atrasado' ? 'prazo atrasado' : undefined}>{grupo.nome}</h2>
          <ul>
            {grupo.itens.map((item) => (
              <motion.li
                key={item.chave}
                variants={entrada}
                custom={resto.indexOf(item)}
                initial="fora"
                animate="dentro"
              >
                <LinhaAgenda item={item} />
              </motion.li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function Destaque({ item }: { item: Item }) {
  return (
    <Link to={`/projeto/${item.trabalhoId}`} className="destaque">
      <span className="destaque-topo">
        <span className={item.data ? `destaque-quando ${urgencia(item.data)}` : 'destaque-quando'}>
          {item.data ? quando(item.data) : 'Sem prazo'}
        </span>
        <span>{item.projeto}</span>
      </span>
      <strong>{item.valor ? `Receber ${moeda(item.valor)}` : item.texto}</strong>
    </Link>
  )
}
