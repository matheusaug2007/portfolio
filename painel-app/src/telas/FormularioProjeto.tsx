import { ChevronDown, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAvisar } from '../componentes/Avisos'
import { Escolhas } from '../componentes/Escolhas'
import { Expansivel } from '../componentes/Expansivel'
import { SeletorIcone } from '../componentes/Icone'
import { ATALHOS_PRAZO, SeletorData } from '../componentes/SeletorData'
import { useDados, type NovoTrabalho } from '../dados/Dados'
import { HOSPEDAGENS, NOME_STATUS, NOME_TIPO, STATUS, TIPOS } from '../dados/tipos'
import { mascararContato } from '../lib/contato'

const NENHUM = 'nenhum'
const NOVO = 'novo'

const VAZIO: NovoTrabalho = {
  nome: '',
  icone: '',
  tipos: [],
  status: 'ativo',
  cliente_id: null,
  link_site: '',
  link_repositorio: '',
  hospedagem: '',
  proximo_passo: '',
  prazo: null,
  observacoes: '',
  monitorar: false,
}

export function FormularioProjeto() {
  const { id } = useParams()
  const { trabalhos, clientes, criarTrabalho, atualizarTrabalho, criarCliente, atualizarCliente } = useDados()
  const navegar = useNavigate()
  const avisar = useAvisar()
  const existente = trabalhos.find((t) => t.id === id)

  const [campos, setCampos] = useState<NovoTrabalho>(existente ?? VAZIO)
  const [escolhaCliente, setEscolhaCliente] = useState(existente?.cliente_id ?? NENHUM)
  const [cliente, setCliente] = useState(() => {
    const atual = clientes.find((c) => c.id === existente?.cliente_id)
    return { nome: atual?.nome ?? '', contato: atual?.contato ?? '', observacoes: atual?.observacoes ?? '' }
  })
  const [mais, setMais] = useState(Boolean(existente))

  const mudar = (mudancas: Partial<NovoTrabalho>) => setCampos((atual) => ({ ...atual, ...mudancas }))
  const voltar = existente ? `/projeto/${existente.id}` : '/projetos'

  function escolherCliente(valor: string) {
    setEscolhaCliente(valor)
    const atual = clientes.find((c) => c.id === valor)
    setCliente({ nome: atual?.nome ?? '', contato: atual?.contato ?? '', observacoes: atual?.observacoes ?? '' })
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    const nome = campos.nome.trim()
    if (!nome) return

    let cliente_id: string | null = null
    if (escolhaCliente === NOVO) {
      if (cliente.nome.trim()) cliente_id = criarCliente({ ...cliente, nome: cliente.nome.trim() })
    } else if (escolhaCliente !== NENHUM) {
      cliente_id = escolhaCliente
      atualizarCliente(cliente_id, { contato: cliente.contato, observacoes: cliente.observacoes })
    }

    const dados = { ...campos, nome, cliente_id }
    avisar(existente ? 'Alterações salvas' : 'Projeto criado')
    if (existente) {
      atualizarTrabalho(existente.id, dados)
      navegar(voltar, { replace: true })
    } else {
      navegar(`/projeto/${criarTrabalho(dados)}`, { replace: true })
    }
  }

  return (
    <form className="formulario" onSubmit={salvar}>
      <header className="topo">
        <h1>{existente ? 'Editar projeto' : 'Novo projeto'}</h1>
        <Link to={voltar} className="redondo" aria-label="Cancelar">
          <X size={18} />
        </Link>
      </header>

      <input
        className="campo campo-nome"
        placeholder="Nome do projeto"
        aria-label="Nome do projeto"
        value={campos.nome}
        onChange={(e) => mudar({ nome: e.target.value })}
        autoFocus={!existente}
        required
      />

      <fieldset>
        <legend>Tipo</legend>
        <Escolhas
          nome="Tipo"
          opcoes={TIPOS.map((t) => ({ valor: t, rotulo: NOME_TIPO[t] }))}
          marcadas={campos.tipos}
          aoTocar={(tipo) =>
            mudar({
              tipos: campos.tipos.includes(tipo)
                ? campos.tipos.filter((t) => t !== tipo)
                : [...campos.tipos, tipo],
            })
          }
        />
      </fieldset>

      <fieldset>
        <legend>Ícone</legend>
        <SeletorIcone projeto={campos} aoTocar={(icone) => mudar({ icone })} />
      </fieldset>

      <fieldset>
        <legend>Status</legend>
        <Escolhas
          nome="Status"
          unica
          opcoes={STATUS.map((s) => ({ valor: s, rotulo: NOME_STATUS[s], status: s }))}
          marcadas={[campos.status]}
          aoTocar={(status) => mudar({ status })}
        />
      </fieldset>

      <fieldset>
        <legend>Cliente</legend>
        <Escolhas
          nome="Cliente"
          unica
          opcoes={[
            { valor: NENHUM, rotulo: 'Nenhum' },
            ...clientes.map((c) => ({ valor: c.id, rotulo: c.nome })),
            { valor: NOVO, rotulo: '+ Novo' },
          ]}
          marcadas={[escolhaCliente]}
          aoTocar={escolherCliente}
        />
        <Expansivel aberto={escolhaCliente !== NENHUM}>
          {escolhaCliente === NOVO && (
            <input
              className="campo"
              placeholder="Nome do cliente"
              aria-label="Nome do cliente"
              value={cliente.nome}
              onChange={(e) => setCliente({ ...cliente, nome: e.target.value })}
            />
          )}
          <input
            className="campo"
            placeholder="Telefone ou e-mail"
            aria-label="Contato do cliente"
            value={cliente.contato}
            onChange={(e) => setCliente({ ...cliente, contato: mascararContato(e.target.value) })}
          />
          <input
            className="campo"
            placeholder="Observações do cliente"
            aria-label="Observações do cliente"
            value={cliente.observacoes}
            onChange={(e) => setCliente({ ...cliente, observacoes: e.target.value })}
          />
        </Expansivel>
      </fieldset>

      <fieldset>
        <legend>Próximo passo</legend>
        <input
          className="campo"
          aria-label="Próximo passo"
          value={campos.proximo_passo}
          onChange={(e) => mudar({ proximo_passo: e.target.value })}
        />
      </fieldset>

      <fieldset>
        <legend>Prazo</legend>
        <SeletorData nome="Prazo" valor={campos.prazo} atalhos={ATALHOS_PRAZO} aoMudar={(prazo) => mudar({ prazo })} />
      </fieldset>

      <button type="button" className="mais" aria-expanded={mais} onClick={() => setMais(!mais)}>
        Links e observações
        <ChevronDown size={18} />
      </button>

      <Expansivel aberto={mais}>
        <fieldset>
          <legend>Site</legend>
          <input
            className="campo"
            type="url"
            placeholder="https://"
            aria-label="Endereço do site"
            value={campos.link_site}
            onChange={(e) => mudar({ link_site: e.target.value })}
          />
        </fieldset>
        <fieldset>
          <legend>Repositório</legend>
          <input
            className="campo"
            type="url"
            placeholder="https://"
            aria-label="Endereço do repositório"
            value={campos.link_repositorio}
            onChange={(e) => mudar({ link_repositorio: e.target.value })}
          />
        </fieldset>
        <fieldset>
          <legend>Hospedagem</legend>
          <Escolhas
            nome="Hospedagem"
            unica
            opcoes={HOSPEDAGENS.map((h) => ({ valor: h as string, rotulo: h }))}
            marcadas={[campos.hospedagem]}
            aoTocar={(h) => mudar({ hospedagem: h === campos.hospedagem ? '' : h })}
          />
        </fieldset>
        <fieldset>
          <legend>Monitorar site</legend>
          <Escolhas
            nome="Monitorar site"
            unica
            opcoes={[
              { valor: 'sim', rotulo: 'Sim' },
              { valor: 'nao', rotulo: 'Não' },
            ]}
            marcadas={[campos.monitorar ? 'sim' : 'nao']}
            aoTocar={(valor) => mudar({ monitorar: valor === 'sim' })}
          />
        </fieldset>
        <fieldset>
          <legend>Observações</legend>
          <textarea
            className="campo"
            rows={4}
            aria-label="Observações"
            value={campos.observacoes}
            onChange={(e) => mudar({ observacoes: e.target.value })}
          />
        </fieldset>
      </Expansivel>

      <div className="salvar">
        <button type="submit" className="botao" disabled={!campos.nome.trim()}>
          {existente ? 'Salvar alterações' : 'Criar projeto'}
        </button>
      </div>
    </form>
  )
}
