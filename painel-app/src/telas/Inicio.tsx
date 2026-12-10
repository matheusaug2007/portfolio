import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { GraficoResposta } from '../componentes/Grafico'
import { LinhaAgenda } from '../componentes/LinhaAgenda'
import { BotaoConferir, horaDaConferencia, LinhaDeploy, ROTULO } from '../componentes/Manutencao'
import { Numero } from '../componentes/Numero'
import { useDados } from '../dados/Dados'
import type { Trabalho, Verificacao } from '../dados/tipos'
import { agrupar, montarAgenda, type Item } from '../lib/agenda'
import { moeda, quando, urgencia } from '../lib/formatos'
import { entrada } from '../lib/movimento'

const NUMEROS = [
  { status: 'ativo', nome: 'Ativos' },
  { status: 'pausado', nome: 'Pausados' },
  { status: 'finalizado', nome: 'Finalizados' },
] as const

// O que está pior aparece primeiro.
const GRAVIDADE: Record<Verificacao['estado'], number> = { erro: 0, atencao: 1, sem_dados: 2, ok: 3 }

/** As verificações de um projeto, por tipo. */
type Checagens = Partial<Record<Verificacao['tipo'], Verificacao>>

export function Inicio() {
  const { trabalhos, cobrancas } = useDados()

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

      <Sites />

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

function Sites() {
  const { trabalhos, verificacoes } = useDados()
  const sites = trabalhos
    .filter((t) => t.monitorar && t.status === 'ativo')
    .map((trabalho) => {
      const checagens: Checagens = Object.fromEntries(
        verificacoes.filter((v) => v.trabalho_id === trabalho.id).map((v) => [v.tipo, v]),
      )
      return { trabalho, checagens }
    })
    // A ordenação é estável: no mesmo estado, vale a ordem dos projetos.
    .sort((a, b) => GRAVIDADE[a.checagens.site?.estado ?? 'sem_dados'] - GRAVIDADE[b.checagens.site?.estado ?? 'sem_dados'])

  if (sites.length === 0) return null

  return (
    <section className="agenda sites">
      <header className="bloco-topo">
        <h2>Sites</h2>
        <BotaoConferir />
      </header>
      <ul className="sites-grade">
        {sites.map(({ trabalho, checagens }, indice) => (
          <motion.li key={trabalho.id} variants={entrada} custom={indice} initial="fora" animate="dentro">
            <CartaoSite trabalho={trabalho} checagens={checagens} />
          </motion.li>
        ))}
      </ul>
    </section>
  )
}

function CartaoSite({ trabalho, checagens }: { trabalho: Trabalho; checagens: Checagens }) {
  const { site, deploy } = checagens
  const estado = site?.estado ?? 'sem_dados'
  // O detalhe vem como "HTTP 200 em 127ms". Sem resposta, não há tempo para destacar.
  const [, codigo, ms] = site?.detalhe.match(/^(HTTP \d+) em (\d+)ms$/) ?? []

  return (
    <article className="cartao-site">
      <header>
        <h3>
          <Link to={`/projeto/${trabalho.id}`}>{trabalho.nome}</Link>
        </h3>
        <span className="selo-site">
          <span className={`ponto ${estado}`} />
          {ROTULO[estado]}
        </span>
      </header>
      {ms ? (
        <p className="cartao-site-tempo">
          <strong>{ms}</strong> ms <small>{codigo}</small>
        </p>
      ) : (
        <p className="cartao-site-tempo cartao-site-sem-tempo">{site?.detalhe || 'Ainda não conferido'}</p>
      )}
      <GraficoResposta trabalhoId={trabalho.id} estado={estado} />
      {deploy && <LinhaDeploy deploy={deploy} />}
      {site && (
        <p className="cartao-site-hora">
          Conferido em <time dateTime={site.verificado_em}>{horaDaConferencia(site.verificado_em)}</time>
        </p>
      )}
    </article>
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
