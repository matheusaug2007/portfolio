import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { LinhaAgenda } from '../componentes/LinhaAgenda'
import { BotaoConferir, horaDaConferencia, ROTULO } from '../componentes/Manutencao'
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
    <section className="agenda">
      <header className="bloco-topo">
        <h2>Sites</h2>
        <BotaoConferir />
      </header>
      <ul>
        {sites.map(({ trabalho, checagens }, indice) => (
          <motion.li key={trabalho.id} variants={entrada} custom={indice} initial="fora" animate="dentro">
            <LinhaSite trabalho={trabalho} checagens={checagens} />
          </motion.li>
        ))}
      </ul>
    </section>
  )
}

function LinhaSite({ trabalho, checagens }: { trabalho: Trabalho; checagens: Checagens }) {
  const { site } = checagens
  const estado = site?.estado ?? 'sem_dados'

  return (
    <Link to={`/projeto/${trabalho.id}`} className="item item-site">
      <span className={`ponto ${estado}`} />
      <strong className="item-projeto">{trabalho.nome}</strong>
      <span className="item-estado">{ROTULO[estado]}</span>
      {/* Deploy, erros e visitas entram aqui quando passarem a ser conferidos. */}
      <span className="item-texto">
        <span className="item-detalhe">{site ? site.detalhe : 'Ainda não conferido'}</span>
        {site && <time dateTime={site.verificado_em}>{horaDaConferencia(site.verificado_em)}</time>}
      </span>
    </Link>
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
