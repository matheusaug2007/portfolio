import { ArrowUpRight, Briefcase, GitBranch, Globe, LogOut, Mail, MessageCircle } from 'lucide-react'
import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { Link, useOutletContext } from 'react-router'
import { Copiar } from '../componentes/Copiar'
import { Numero } from '../componentes/Numero'
import { useDados } from '../dados/Dados'
import { PERFIL } from '../dados/perfil'
import { moeda } from '../lib/formatos'
import { entrada } from '../lib/movimento'

const semProtocolo = (link: string) => link.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')

const CONTATOS = [
  { nome: 'WhatsApp', Icone: MessageCircle, valor: PERFIL.telefone, copiar: PERFIL.telefone, link: PERFIL.whatsapp },
  { nome: 'E-mail', Icone: Mail, valor: PERFIL.email, copiar: PERFIL.email, link: `mailto:${PERFIL.email}` },
  { nome: 'Site', Icone: Globe, valor: semProtocolo(PERFIL.site), copiar: PERFIL.site, link: PERFIL.site },
  { nome: 'GitHub', Icone: GitBranch, valor: PERFIL.github.split('/').pop()!, copiar: PERFIL.github, link: PERFIL.github },
  { nome: 'LinkedIn', Icone: Briefcase, valor: PERFIL.linkedin.split('/').pop()!, copiar: PERFIL.linkedin, link: PERFIL.linkedin },
]

export function Conta() {
  const { sair } = useOutletContext<{ sair: () => void }>()
  const { trabalhos, clientes, cobrancas } = useDados()

  const somar = (pagas: boolean) =>
    cobrancas.filter((c) => Boolean(c.pago_em) === pagas).reduce((soma, c) => soma + c.valor, 0)

  const numeros = [
    { nome: 'Projetos', texto: String(trabalhos.length), para: '/projetos' },
    { nome: 'Clientes', texto: String(clientes.length) },
    { nome: 'Recebido', texto: moeda(somar(true)) },
    { nome: 'A receber', texto: moeda(somar(false)), para: '/projetos?receber=1' },
  ]

  // Cada bloco entra um pouco depois do anterior.
  const entrar = (ordem: number) => ({
    variants: entrada,
    custom: ordem * 2,
    initial: 'fora',
    animate: 'dentro',
  })

  return (
    <>
      <header className="topo">
        <h1>Conta</h1>
      </header>

      <motion.section className="perfil" {...entrar(0)}>
        <img src={PERFIL.foto} alt={`Foto de ${PERFIL.nome}`} width="96" height="96" />
        <div>
          <h2>{PERFIL.nome}</h2>
          <ul className="etiquetas">
            <li>{PERFIL.atuacao}</li>
            <li>{PERFIL.formacao}</li>
          </ul>
        </div>
      </motion.section>

      <motion.div className="numeros" {...entrar(1)}>
        {numeros.map(({ nome, texto, para }) => {
          const miolo = (
            <>
              <span>{nome}</span>
              <strong style={{ '--letras': texto.length } as CSSProperties}>
                <Numero texto={texto} />
              </strong>
            </>
          )
          return para ? (
            <Link key={nome} to={para}>
              {miolo}
            </Link>
          ) : (
            <div key={nome}>{miolo}</div>
          )
        })}
      </motion.div>

      <div className="conta-grade">
        <motion.section className="bloco" {...entrar(2)}>
          <header className="bloco-topo">
            <h2>Contato</h2>
          </header>
          <ul className="linhas">
            {CONTATOS.map(({ nome, Icone, valor, copiar, link }) => (
              <li key={nome} className="linha contato">
                <Icone size={18} />
                <strong>{nome}</strong>
                <span>{valor}</span>
                <Copiar texto={copiar} nome={nome} />
                <a className="redondo" href={link} target="_blank" rel="noreferrer" aria-label={`Abrir ${nome}`}>
                  <ArrowUpRight size={17} />
                </a>
              </li>
            ))}
          </ul>
        </motion.section>

        <motion.div className="conta-coluna" {...entrar(3)}>
          <section className="bloco">
            <header className="bloco-topo">
              <h2>Sobre</h2>
            </header>
            <p className="anotacao">{PERFIL.sobre}</p>
            <ul className="etiquetas">
              {PERFIL.tecnologias.map((nome) => (
                <li key={nome}>{nome}</li>
              ))}
            </ul>
          </section>

          <section className="bloco">
            <header className="bloco-topo">
              <h2>No site</h2>
            </header>
            <div className="atalhos">
              {PERFIL.vitrine.map(({ nome, link }) => (
                <a key={nome} href={link} target="_blank" rel="noreferrer">
                  {nome} <ArrowUpRight size={16} />
                </a>
              ))}
            </div>
          </section>

          <button type="button" className="botao botao-contorno" onClick={sair}>
            <LogOut size={18} /> Sair
          </button>
        </motion.div>
      </div>
    </>
  )
}
