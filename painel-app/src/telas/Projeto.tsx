import { ArrowLeft, Check, ExternalLink, GitBranch, Globe, Mail, MessageCircle, Pencil } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ApagarProjeto } from '../componentes/ApagarProjeto'
import { useAvisar } from '../componentes/Avisos'
import { Cobrancas } from '../componentes/Cobrancas'
import { Conversas } from '../componentes/Conversas'
import { Copiar } from '../componentes/Copiar'
import { Escolhas } from '../componentes/Escolhas'
import { Expansivel } from '../componentes/Expansivel'
import { Icone } from '../componentes/Icone'
import { Manutencao } from '../componentes/Manutencao'
import { ATALHOS_PRAZO, SeletorData } from '../componentes/SeletorData'
import { useDados } from '../dados/Dados'
import { NOME_STATUS, NOME_TIPO, STATUS, type Trabalho } from '../dados/tipos'
import { linkEmail } from '../lib/contato'
import { dataCurta, quando, urgencia } from '../lib/formatos'
import { usePortfolio } from '../portfolio/Portfolio'
import { enderecoDaLista } from '../lib/ultimaLista'

export function Projeto() {
  const { id } = useParams()
  const { trabalhos } = useDados()
  const trabalho = trabalhos.find((t) => t.id === id)

  if (!trabalho) {
    return (
      <div className="vazio">
        <h1>Projeto não encontrado</h1>
        <Link to="/projetos" className="botao botao-contorno">
          Ver projetos
        </Link>
      </div>
    )
  }

  // A chave zera os formulários abertos ao trocar de projeto.
  return <Detalhes key={trabalho.id} trabalho={trabalho} />
}

function Detalhes({ trabalho }: { trabalho: Trabalho }) {
  const { clientes, atualizarTrabalho } = useDados()
  const { projetos: vitrine } = usePortfolio()
  const semBarra = (endereco: string) => endereco.replace(/\/+$/, '').toLowerCase()
  // Já está no portfólio quando algum projeto de lá aponta para o mesmo site.
  const naVitrine = trabalho.link_site
    ? vitrine.find((p) => semBarra(p.url) === semBarra(trabalho.link_site))
    : undefined
  const avisar = useAvisar()
  const [mudandoPrazo, setMudandoPrazo] = useState(false)
  const cliente = clientes.find((c) => c.id === trabalho.cliente_id)
  const telefone = cliente && !cliente.contato.includes('@') ? cliente.contato.replace(/\D/g, '') : ''

  return (
    <>
      <header className="topo">
        <Link to={enderecoDaLista()} className="redondo" aria-label="Voltar para projetos">
          <ArrowLeft size={18} />
        </Link>
        <Link to={`/projeto/${trabalho.id}/editar`} className="redondo" aria-label="Editar projeto">
          <Pencil size={17} />
        </Link>
      </header>

      <div className="titulo-projeto">
        <Icone trabalho={trabalho} grande />
        <h1>{trabalho.nome}</h1>
        {trabalho.tipos.length > 0 && (
          <ul className="etiquetas">
            {trabalho.tipos.map((tipo) => (
              <li key={tipo}>{NOME_TIPO[tipo]}</li>
            ))}
          </ul>
        )}
        <Escolhas
          nome="Status"
          unica
          opcoes={STATUS.map((s) => ({ valor: s, rotulo: NOME_STATUS[s], status: s }))}
          marcadas={[trabalho.status]}
          aoTocar={(status) => {
            const antes = trabalho.status
            if (status === antes) return
            atualizarTrabalho(trabalho.id, { status })
            avisar(`Status: ${NOME_STATUS[status]}`, () => atualizarTrabalho(trabalho.id, { status: antes }))
          }}
        />
      </div>

      <ProximoPasso trabalho={trabalho} />

      <div className="detalhes">
        <div className="detalhes-lado">
          <section className="bloco">
            <header className="bloco-topo">
              <h2>Prazo</h2>
              <button type="button" className="texto-botao" onClick={() => setMudandoPrazo(!mudandoPrazo)}>
                {mudandoPrazo ? 'Fechar' : 'Mudar'}
              </button>
            </header>
            {trabalho.prazo ? (
              <p className="prazo-grande">
                {dataCurta(trabalho.prazo)}
                {(trabalho.status === 'ativo' || trabalho.status === 'pausado') && (
                  <span className={`prazo ${urgencia(trabalho.prazo)}`}>{quando(trabalho.prazo)}</span>
                )}
              </p>
            ) : (
              <p className="vazio-linha">Sem prazo</p>
            )}
            <Expansivel aberto={mudandoPrazo}>
              <SeletorData
                nome="Prazo"
                valor={trabalho.prazo}
                atalhos={ATALHOS_PRAZO}
                aoMudar={(prazo) => {
                  const antes = trabalho.prazo
                  if (prazo === antes) return
                  atualizarTrabalho(trabalho.id, { prazo })
                  avisar('Prazo salvo', () => atualizarTrabalho(trabalho.id, { prazo: antes }))
                }}
              />
            </Expansivel>
          </section>

          <section className="bloco">
            <header className="bloco-topo">
              <h2>Links</h2>
              {trabalho.hospedagem && <span className="hospedagem">{trabalho.hospedagem}</span>}
            </header>
            <div className="atalhos">
              {trabalho.link_site && (
                <a href={trabalho.link_site} target="_blank" rel="noreferrer">
                  <ExternalLink size={18} /> Site
                </a>
              )}
              {trabalho.link_repositorio && (
                <a href={trabalho.link_repositorio} target="_blank" rel="noreferrer">
                  <GitBranch size={18} /> Repositório
                </a>
              )}
              {!trabalho.link_site && !trabalho.link_repositorio && (
                <Link to={`/projeto/${trabalho.id}/editar`}>Adicionar link</Link>
              )}
              {/* Só título e link vão para o portfólio: nada de cliente, valores ou observações. */}
              {naVitrine ? (
                <Link to={`/portfolio/${naVitrine.id}`}>
                  <Globe size={18} /> No portfólio
                </Link>
              ) : (
                <Link
                  to="/portfolio/novo"
                  state={{ titulo: trabalho.nome, link: /^https:\/\//i.test(trabalho.link_site) ? trabalho.link_site : '' }}
                >
                  <Globe size={18} /> Adicionar ao portfólio
                </Link>
              )}
            </div>
          </section>

          <Manutencao trabalho={trabalho} />

          {cliente && (
            <section className="bloco">
              <header className="bloco-topo">
                <h2>Cliente</h2>
              </header>
              <p className="cliente-nome">{cliente.nome}</p>
              {cliente.contato && (
                <div className="cliente-contato">
                  <span>{cliente.contato}</span>
                  <Copiar texto={cliente.contato} nome="contato" />
                </div>
              )}
              {cliente.observacoes && <p className="anotacao">{cliente.observacoes}</p>}
              <div className="atalhos">
                {telefone && (
                  <a href={`https://wa.me/55${telefone}`} target="_blank" rel="noreferrer">
                    <MessageCircle size={18} /> WhatsApp
                  </a>
                )}
                {cliente.contato.includes('@') && (
                  <a href={linkEmail(cliente.contato)}>
                    <Mail size={18} /> E-mail
                  </a>
                )}
              </div>
            </section>
          )}

          {trabalho.observacoes && (
            <section className="bloco">
              <header className="bloco-topo">
                <h2>Observações</h2>
              </header>
              <p className="anotacao">{trabalho.observacoes}</p>
            </section>
          )}
        </div>

        <div className="detalhes-principal">
          <Cobrancas trabalhoId={trabalho.id} />
          <Conversas trabalho={trabalho} />
          <ApagarProjeto trabalho={trabalho} />
        </div>
      </div>
    </>
  )
}

function ProximoPasso({ trabalho }: { trabalho: Trabalho }) {
  const { atualizarTrabalho } = useDados()
  const avisar = useAvisar()
  const [rascunho, setRascunho] = useState<string | null>(null)

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    atualizarTrabalho(trabalho.id, { proximo_passo: (rascunho ?? '').trim() })
    setRascunho(null)
    avisar('Próximo passo salvo')
  }

  return (
    <section className="passo">
      <h2>Próximo passo</h2>
      {rascunho === null ? (
        <button type="button" className="passo-texto" onClick={() => setRascunho(trabalho.proximo_passo)}>
          {trabalho.proximo_passo || 'Definir'}
          <Pencil size={16} />
        </button>
      ) : (
        <form onSubmit={salvar}>
          <input
            aria-label="Próximo passo"
            value={rascunho}
            onChange={(e) => setRascunho(e.target.value)}
            autoFocus
          />
          <button type="submit" aria-label="Salvar próximo passo">
            <Check size={20} />
          </button>
        </form>
      )}
    </section>
  )
}
