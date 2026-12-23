import { ArrowLeft, FolderPlus, Layers, Mail, MessageCircle, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAvisar } from '../componentes/Avisos'
import { Confirmar } from '../componentes/Confirmar'
import { Copiar } from '../componentes/Copiar'
import { Escolhas } from '../componentes/Escolhas'
import { useDados } from '../dados/Dados'
import { NOME_SITUACAO, type Pedido } from '../dados/tipos'
import { lerTelefone, linkEmail, primeiroNome } from '../lib/contato'
import { diaDoPedido, espera } from '../lib/formatos'

export function Orcamento() {
  const { id } = useParams()
  const { pedidos } = useDados()
  const pedido = pedidos.find((p) => p.id === id)

  if (!pedido) {
    return (
      <div className="vazio">
        <h1>Orçamento não encontrado</h1>
        <Link to="/orcamentos" className="botao botao-contorno">
          Ver orçamentos
        </Link>
      </div>
    )
  }

  // A chave zera a anotação em andamento ao trocar de pedido.
  return <Detalhes key={pedido.id} pedido={pedido} />
}

function Detalhes({ pedido }: { pedido: Pedido }) {
  const { atualizarPedido, apagarPedido, virarProjeto } = useDados()
  const navegar = useNavigate()
  const avisar = useAvisar()
  const [anotacoes, setAnotacoes] = useState(pedido.anotacoes)
  const [apagando, setApagando] = useState(false)

  const voltar = pedido.situacao === 'novo' ? '/orcamentos' : `/orcamentos?ver=${pedido.situacao}`
  const porEmail = pedido.contato.includes('@')
  const telefone = porEmail ? null : lerTelefone(pedido.contato)
  const ola = `Olá, ${primeiroNome(pedido.nome)}! Recebi seu pedido de orçamento pelo site.`

  function guardarAnotacoes() {
    if (anotacoes.trim() === pedido.anotacoes) return
    atualizarPedido(pedido.id, { anotacoes: anotacoes.trim() })
    avisar('Anotação salva')
  }

  return (
    <div className="pedido">
      <header className="topo">
        <Link to={voltar} className="redondo" aria-label="Voltar para orçamentos">
          <ArrowLeft size={18} />
        </Link>
      </header>

      <div className="titulo-projeto">
        <h1>{pedido.nome}</h1>
        <p className="vazio-linha">
          Pedido em {diaDoPedido(pedido.recebido_em)}
          {pedido.situacao === 'novo' && espera(pedido.recebido_em).dias > 0 && ` · ${espera(pedido.recebido_em).texto}`}
        </p>
        {/* "Fechado" é marcado sozinho ao virar projeto. */}
        <Escolhas
          nome="Situação"
          unica
          opcoes={(['novo', 'conversando', 'fechado', 'descartado'] as const).map((s) => ({
            valor: s,
            rotulo: NOME_SITUACAO[s],
          }))}
          marcadas={[pedido.situacao]}
          aoTocar={(situacao) => {
            const antes = pedido.situacao
            if (situacao === antes) return
            atualizarPedido(pedido.id, { situacao })
            avisar(`Situação: ${NOME_SITUACAO[situacao]}`, () => atualizarPedido(pedido.id, { situacao: antes }))
          }}
        />
      </div>

      <section className="bloco">
        <header className="bloco-topo">
          <h2>O que precisa</h2>
        </header>
        <p className="anotacao pedido-mensagem">{pedido.mensagem}</p>
      </section>

      <section className="bloco">
        <header className="bloco-topo">
          <h2>Contato</h2>
        </header>
        <div className="cliente-contato">
          <span>{pedido.contato}</span>
          <Copiar texto={pedido.contato} nome="contato" />
        </div>
        <div className="atalhos">
          {telefone && (
            <a href={`https://wa.me/${telefone}?text=${encodeURIComponent(ola)}`} target="_blank" rel="noreferrer">
              <MessageCircle size={18} /> WhatsApp
            </a>
          )}
          {porEmail && (
            <a href={linkEmail(pedido.contato)}>
              <Mail size={18} /> E-mail
            </a>
          )}
        </div>
      </section>

      <section className="bloco">
        <header className="bloco-topo">
          <h2>Anotações</h2>
        </header>
        {/* Salva ao sair do campo. */}
        <textarea
          className="campo"
          rows={4}
          aria-label="Anotações"
          placeholder="O que foi conversado e alinhado"
          value={anotacoes}
          onChange={(e) => setAnotacoes(e.target.value)}
          onBlur={guardarAnotacoes}
        />
      </section>

      {pedido.trabalho_id ? (
        <Link to={`/projeto/${pedido.trabalho_id}`} className="botao">
          <Layers size={18} /> Abrir projeto
        </Link>
      ) : (
        <button
          type="button"
          className="botao"
          onClick={() => {
            guardarAnotacoes()
            const projeto = virarProjeto(pedido.id)
            if (!projeto) return
            avisar('Projeto criado')
            navegar(`/projeto/${projeto}`)
          }}
        >
          <FolderPlus size={18} /> Virar projeto
        </button>
      )}

      <button type="button" className="botao botao-contorno botao-apagar" onClick={() => setApagando(true)}>
        <Trash2 size={18} /> Apagar orçamento
      </button>
      <Confirmar
        aberto={apagando}
        titulo={`Apagar o orçamento de “${pedido.nome}”?`}
        confirmar="Apagar"
        cancelar="Cancelar"
        perigo
        aoConfirmar={() => {
          setApagando(false)
          navegar(voltar, { replace: true })
          apagarPedido(pedido.id)
          avisar('Orçamento apagado')
        }}
        aoCancelar={() => setApagando(false)}
      />
    </div>
  )
}
