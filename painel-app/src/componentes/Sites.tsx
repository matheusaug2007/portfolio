import { ArrowUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import { useDados } from '../dados/Dados'
import type { Trabalho, Verificacao } from '../dados/tipos'
import { lerResposta, segundos, velocidade } from '../lib/formatos'
import { entrada } from '../lib/movimento'
import { GraficoResposta } from './Grafico'
import { BotaoConferir, horaDaConferencia, LinhaDeploy, ROTULO, TempoNoAr } from './Manutencao'
import { NotaGoogle } from './NotaGoogle'

// O que está pior aparece primeiro.
const GRAVIDADE: Record<Verificacao['estado'], number> = { erro: 0, atencao: 1, sem_dados: 2, ok: 3 }

// A mesma largura em que o menu vai para a lateral.
const TELA_LARGA = '(min-width: 900px)'

function useTelaLarga() {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = window.matchMedia(TELA_LARGA)
      consulta.addEventListener('change', avisar)
      return () => consulta.removeEventListener('change', avisar)
    },
    () => window.matchMedia(TELA_LARGA).matches,
  )
}

interface Site {
  trabalho: Trabalho
  estado: Verificacao['estado']
  site?: Verificacao
  deploy?: Verificacao
  /** A resposta em palavras, e o tempo quando o site respondeu bem. */
  frase: string
  ms?: number
}

/** Seção Sites do Início: a lista de todos e os detalhes de um por vez. */
export function Sites() {
  const { trabalhos, verificacoes } = useDados()
  const larga = useTelaLarga()
  const [escolhido, setEscolhido] = useState<string>()

  const sites: Site[] = trabalhos
    .filter((t) => t.monitorar && t.status === 'ativo')
    .map((trabalho) => {
      const doProjeto = verificacoes.filter((v) => v.trabalho_id === trabalho.id)
      const site = doProjeto.find((v) => v.tipo === 'site')
      const deploy = doProjeto.find((v) => v.tipo === 'deploy')
      return { trabalho, estado: site?.estado ?? 'sem_dados', site, deploy, ...lerResposta(site?.detalhe ?? '') }
    })
    // A ordenação é estável: no mesmo estado, vale a ordem dos projetos.
    .sort((a, b) => GRAVIDADE[a.estado] - GRAVIDADE[b.estado])

  if (sites.length === 0) return null

  // Sem escolha, mostra o primeiro, que é o que está pior.
  const atual = sites.find((s) => s.trabalho.id === escolhido) ?? sites[0]
  const noAr = sites.filter((s) => s.estado === 'ok').length

  return (
    <section className="agenda sites">
      <header className="bloco-topo">
        <h2>Sites</h2>
        <BotaoConferir />
      </header>
      <p className="sites-resumo">
        <strong>
          {noAr} de {sites.length}
        </strong>{' '}
        no ar
      </p>
      <div className="sites-painel">
        <ul className="sites-lista">
          {sites.map((s, indice) => {
            const ativo = s === atual
            return (
              <motion.li key={s.trabalho.id} variants={entrada} custom={indice} initial="fora" animate="dentro">
                <button
                  type="button"
                  className="site-item"
                  aria-pressed={ativo}
                  onClick={() => setEscolhido(s.trabalho.id)}
                >
                  <span className={`ponto ${s.estado}`} role="img" aria-label={ROTULO[s.estado]} />
                  <span className="site-nome">{s.trabalho.nome}</span>
                  <span className={`site-valor ${s.estado}`}>
                    {s.estado === 'ok' && s.ms !== undefined ? segundos(s.ms) : ROTULO[s.estado]}
                  </span>
                </button>
                {!larga && ativo && <Detalhe {...s} />}
              </motion.li>
            )
          })}
        </ul>
        {larga && <Detalhe key={atual.trabalho.id} {...atual} />}
      </div>
    </section>
  )
}

function Detalhe({ trabalho, estado, site, deploy, frase, ms }: Site) {
  const link = trabalho.link_site.trim()
  const endereco = /^https?:\/\//i.test(link) ? link : `https://${link}`

  return (
    <article className="site-detalhe">
      <header>
        <h3>{trabalho.nome}</h3>
        <span className="selo-site">
          <span className={`ponto ${estado}`} />
          {ROTULO[estado]}
        </span>
      </header>
      {ms !== undefined ? (
        <p className="site-tempo">
          <small>Respondeu em</small>
          <strong>{segundos(ms)}</strong>
          <small>{velocidade(ms)}</small>
        </p>
      ) : (
        <p className="site-tempo site-sem-tempo">{frase || 'Ainda não conferido'}</p>
      )}
      <GraficoResposta trabalhoId={trabalho.id} estado={estado} grande />
      <TempoNoAr trabalhoId={trabalho.id} />
      {deploy && <LinhaDeploy deploy={deploy} />}
      {link && <NotaGoogle key={trabalho.id} trabalhoId={trabalho.id} />}
      <footer>
        {site && (
          <span>
            Conferido em <time dateTime={site.verificado_em}>{horaDaConferencia(site.verificado_em)}</time>
          </span>
        )}
        <Link to={`/projeto/${trabalho.id}`}>Ver projeto</Link>
        {link && (
          <a href={endereco} target="_blank" rel="noreferrer">
            Abrir site <ArrowUpRight size={14} />
          </a>
        )}
      </footer>
    </article>
  )
}
