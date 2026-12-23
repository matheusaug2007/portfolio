import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Copiar } from '../componentes/Copiar'
import { useSearchParams } from 'react-router'
import { Numero } from '../componentes/Numero'
import { useVisitas } from '../dados/visitas'
import { entrada, MOLA_ABA } from '../lib/movimento'
import { linkRastreavel, PERIODOS, resumir, type Barra, type Fatia } from '../lib/visitas'

const pessoas = (n: number) => (n === 1 ? '1 pessoa' : `${n} pessoas`)

export function Visitas() {
  const { registros, falhou, carregar } = useVisitas()
  const [busca, setBusca] = useSearchParams()
  const periodo = PERIODOS.find((p) => String(p) === busca.get('dias')) ?? 7

  return (
    <>
      <header className="topo">
        <h1>Visitas</h1>
        <div className="vis-periodos" role="group" aria-label="Período">
          {PERIODOS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === periodo}
              onClick={() => setBusca(p === 7 ? {} : { dias: String(p) }, { replace: true })}
            >
              {p === periodo && <motion.span layoutId="vis-periodo" className="vis-periodo-ativo" transition={MOLA_ABA} />}
              <span>{p} dias</span>
            </button>
          ))}
        </div>
      </header>

      {!registros && !falhou && <p className="vazio-linha">Carregando…</p>}

      {falhou && !registros && (
        <div className="vazio">
          <p>Não deu para carregar as visitas.</p>
          <button type="button" className="botao" onClick={carregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {registros && registros.length === 0 && (
        <div className="vazio">
          <h2>Nenhuma visita ainda</h2>
          <p className="vazio-linha">
            A contagem começou agora. Quando alguém entrar no seu site, aparece aqui. As suas visitas não contam.
          </p>
          <div className="vis-grade">
            <SeusLinks ordem={0} />
          </div>
        </div>
      )}

      {registros && registros.length > 0 && <Conteudo resumo={resumir(registros, periodo)} periodo={periodo} />}
    </>
  )
}

function Conteudo({ resumo, periodo }: { resumo: ReturnType<typeof resumir>; periodo: number }) {
  const { pessoas: total, diferenca, caminho, contatos } = resumo
  const porcento = (n: number) => (total ? Math.round((n / total) * 100) : 0)

  return (
    <>
      <section className="vis-capa">
        <p className="vis-numero">
          <Numero texto={String(total)} />
        </p>
        <p className="vis-frase">
          {total === 1 ? 'pessoa entrou' : 'pessoas entraram'} no seu site nos últimos {periodo} dias
        </p>
        {diferenca !== null && (
          <p className={diferenca > 0 ? 'vis-mudanca subiu' : diferenca < 0 ? 'vis-mudanca caiu' : 'vis-mudanca'}>
            {diferenca > 0 && <ArrowUpRight size={15} />}
            {diferenca < 0 && <ArrowDownRight size={15} />}
            {diferenca === 0
              ? `Igual aos ${periodo} dias anteriores`
              : `${Math.abs(diferenca)} a ${diferenca > 0 ? 'mais' : 'menos'} que nos ${periodo} dias anteriores`}
          </p>
        )}
        <Colunas barras={resumo.tempo} titulo="Pessoas por dia" alta />
      </section>

      <div className="vis-grade">
        <Cartao titulo="O caminho até você" ordem={0} largo>
          <ol className="vis-caminho">
            {caminho.map((passo, i) => (
              <li key={passo.nome}>
                <span className="vis-linha-topo">
                  <span>{passo.nome}</span>
                  <span>
                    <strong>{passo.pessoas}</strong>
                    {i > 0 && <small>{porcento(passo.pessoas)}%</small>}
                  </span>
                </span>
                <Trilho parte={total ? passo.pessoas / total : 0} />
              </li>
            ))}
          </ol>
          <p className="vis-nota">{conselho(caminho)}</p>
          {caminho[3].pessoas > 0 && (
            <ul className="vis-contatos">
              {contatos
                .filter((c) => c.pessoas > 0)
                .map((c) => (
                  <li key={c.nome}>
                    {c.nome} <strong>{c.pessoas}</strong>
                  </li>
                ))}
            </ul>
          )}
        </Cartao>

        <Cartao titulo="De onde vieram" ordem={1}>
          <Ranking fatias={resumo.origens} />
          {resumo.origens.some((o) => o.chamaram) && (
            <p className="vis-nota">"Chamaram" são as pessoas daquela origem que falaram com você.</p>
          )}
        </Cartao>

        <Cartao titulo="Projetos que mais clicaram" ordem={2}>
          {resumo.projetos.length ? (
            <Ranking fatias={resumo.projetos} />
          ) : (
            <p className="vazio-linha">Ninguém abriu um projeto neste período.</p>
          )}
        </Cartao>

        <Cartao titulo="Que horas entram" ordem={3}>
          <Colunas barras={resumo.horarios} titulo="Pessoas por horário" />
          {resumo.pico && (
            <p className="vis-nota">
              O horário mais cheio é {resumo.pico.completo}. Bom momento para postar o link.
            </p>
          )}
        </Cartao>

        <Cartao titulo="Quem visita" ordem={4}>
          <div className="vis-divisao" role="img" aria-label={`${porcento(resumo.celular)}% pelo celular`}>
            <span style={{ flexGrow: resumo.celular }} />
            <span style={{ flexGrow: total - resumo.celular }} />
          </div>
          <ul className="vis-legenda">
            <li>
              <i /> Celular <strong>{porcento(resumo.celular)}%</strong>
            </li>
            <li>
              <i /> Computador <strong>{total ? 100 - porcento(resumo.celular) : 0}%</strong>
            </li>
          </ul>
          <p className="vis-nota">
            {resumo.voltaram === 0
              ? 'Ninguém voltou em outro dia ainda.'
              : `${pessoas(resumo.voltaram)} ${resumo.voltaram === 1 ? 'voltou' : 'voltaram'} em outro dia.`}
          </p>
        </Cartao>

        <SeusLinks ordem={5} />
      </div>
    </>
  )
}

const ATALHOS = ['Instagram', 'LinkedIn', 'WhatsApp', 'Currículo', 'Cartão de visita', 'QR code']

/** Um link do site para cada lugar onde você divulga: quem entra por ele aparece com esse nome em "De onde vieram". */
function SeusLinks({ ordem }: { ordem: number }) {
  const [nome, setNome] = useState('')
  const link = linkRastreavel(nome)

  return (
    <Cartao titulo="Seus links" ordem={ordem} largo>
      <p className="vis-nota">
        Use um link para cada lugar onde você divulga o site. Quem entrar por ele aparece com esse nome em "De onde vieram".
      </p>
      <input
        className="campo"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Onde vai usar? Ex.: bio do Instagram"
        aria-label="Onde vai usar o link"
        maxLength={40}
      />
      <div className="vis-atalhos" role="group" aria-label="Sugestões">
        {ATALHOS.map((a) => (
          <button key={a} type="button" aria-pressed={nome === a} onClick={() => setNome(a)}>
            {a}
          </button>
        ))}
      </div>
      {link && (
        <div className="vis-link">
          <code>{link}</code>
          <Copiar texto={link} nome="link" />
        </div>
      )}
    </Cartao>
  )
}

/** Uma frase dizendo onde mais gente desiste. */
function conselho(caminho: Fatia[]) {
  const [entraram, projetos, contato, chamaram] = caminho.map((p) => p.pessoas)
  // Com pouca gente, qualquer conclusão seria chute.
  if (entraram < 10) return 'Com mais algumas visitas dá para ver onde as pessoas desistem.'
  const perdas = [
    { perdeu: 1 - projetos / entraram, texto: 'Muita gente sai antes de ver os projetos: vale encurtar o começo do site.' },
    { perdeu: projetos ? 1 - contato / projetos : 0, texto: 'Muita gente vê os projetos e não chega no contato: vale um botão de conversa ali no meio.' },
    { perdeu: contato ? 1 - chamaram / contato : 0, texto: 'Muita gente chega no contato e não chama: vale deixar o convite mais direto.' },
  ].sort((a, b) => b.perdeu - a.perdeu)
  return perdas[0].perdeu > 0.4 ? perdas[0].texto : 'O caminho está bom: pouca gente desiste no meio.'
}

function Cartao({ titulo, ordem, largo, children }: { titulo: string; ordem: number; largo?: boolean; children: React.ReactNode }) {
  return (
    <motion.section
      className={largo ? 'vis-cartao largo' : 'vis-cartao'}
      variants={entrada}
      custom={ordem}
      initial="fora"
      animate="dentro"
    >
      <h2>{titulo}</h2>
      {children}
    </motion.section>
  )
}

/** Barra deitada que cresce até a parte que representa (0 a 1). */
function Trilho({ parte }: { parte: number }) {
  return (
    <span className="vis-trilho" aria-hidden="true">
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(parte, 1) * 100}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </span>
  )
}

function Ranking({ fatias }: { fatias: Fatia[] }) {
  const maior = fatias[0]?.pessoas ?? 1
  return (
    <ul className="vis-ranking">
      {fatias.map((f) => (
        <li key={f.nome}>
          <span className="vis-linha-topo">
            <span>{f.nome}</span>
            <span>
              <strong>{f.pessoas}</strong>
              {!!f.chamaram && <small className="vis-chamaram">{f.chamaram} {f.chamaram === 1 ? 'chamou' : 'chamaram'}</small>}
            </span>
          </span>
          <Trilho parte={f.pessoas / maior} />
        </li>
      ))}
    </ul>
  )
}

/** Colunas em pé. Tocar ou passar o mouse mostra o número daquela coluna. */
function Colunas({ barras, titulo, alta }: { barras: Barra[]; titulo: string; alta?: boolean }) {
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const maior = Math.max(1, ...barras.map((b) => b.pessoas))
  const marcada = escolhida === null ? undefined : barras[escolhida]
  // Com muitas colunas, só alguns nomes cabem embaixo.
  const salto = Math.ceil(barras.length / 8)

  return (
    <figure className="vis-colunas">
      <figcaption aria-live="polite">
        {marcada ? (
          <>
            <strong>{pessoas(marcada.pessoas)}</strong> · {marcada.completo}
          </>
        ) : (
          titulo
        )}
      </figcaption>
      <div className={alta ? 'vis-area alta' : 'vis-area'} onMouseLeave={() => setEscolhida(null)}>
        {barras.map((b, i) => (
          <button
            key={b.completo}
            type="button"
            className={i === escolhida ? 'marcada' : undefined}
            aria-label={`${b.completo}: ${pessoas(b.pessoas)}`}
            onMouseEnter={() => setEscolhida(i)}
            onFocus={() => setEscolhida(i)}
            onClick={() => setEscolhida(i)}
          >
            <motion.span
              className={b.pessoas ? undefined : 'zero'}
              initial={{ height: 0 }}
              animate={{ height: `${(b.pessoas / maior) * 100}%` }}
              transition={{ duration: 0.5, ease: 'easeOut', delay: Math.min(i, 30) * 0.012 }}
            />
          </button>
        ))}
      </div>
      <div className="vis-nomes" aria-hidden="true">
        {barras.map((b, i) => (
          // Conta de trás para a frente, para o dia de hoje sempre ter nome.
          <span key={b.completo}>{(barras.length - 1 - i) % salto === 0 ? b.rotulo : ''}</span>
        ))}
      </div>
    </figure>
  )
}
