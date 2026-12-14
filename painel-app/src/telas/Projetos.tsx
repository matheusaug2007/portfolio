import { Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Abas } from '../componentes/Abas'
import { useAvisar } from '../componentes/Avisos'
import { Escolhas } from '../componentes/Escolhas'
import { Grade } from '../componentes/Grade'
import { PainelFiltros } from '../componentes/PainelFiltros'
import { Quadro } from '../componentes/Quadro'
import { Seletor } from '../componentes/Seletor'
import { useDados } from '../dados/Dados'
import { NOME_STATUS, NOME_TIPO, PLURAL_STATUS, STATUS, type Status, type Tipo, type Trabalho } from '../dados/tipos'
import { useCelular } from '../lib/celular'
import { semAcento } from '../lib/formatos'
import { guardarLista } from '../lib/ultimaLista'

const VISAO = 'painel-visao'

export function Projetos() {
  const { trabalhos, clientes, cobrancas, reorganizar } = useDados()
  const avisar = useAvisar()
  // Grade ou quadro: o aparelho lembra a última escolha.
  const [visao, setVisao] = useState(() => (localStorage.getItem(VISAO) === 'quadro' ? 'quadro' : 'grade'))
  const celular = useCelular()
  // No celular não há quadro: é sempre a lista, um status por vez.
  const quadro = !celular && visao === 'quadro'
  // Os filtros ficam no endereço.
  const [filtros, setFiltros] = useSearchParams()
  const busca = filtros.get('busca') ?? ''
  const tipos = filtros.getAll('tipo')
  const receber = filtros.has('receber')
  // No celular a lista abre nos ativos. Buscando ou vendo o que há a receber, procura em todos.
  const padrao = celular && !busca.trim() && !receber ? 'ativo' : 'todos'
  const status = filtros.get('status') ?? padrao

  useEffect(() => guardarLista(filtros.toString()), [filtros])

  function mudar(alterar: (novos: URLSearchParams) => void) {
    const novos = new URLSearchParams(filtros)
    alterar(novos)
    setFiltros(novos, { replace: true })
  }

  const definir = (nome: string, valor: string) =>
    mudar((novos) => (valor ? novos.set(nome, valor) : novos.delete(nome)))

  // No celular o "todos" fica escrito no endereço, porque ali o padrão são os ativos.
  const verStatus = (valor: string) => definir('status', valor === 'todos' && !celular ? '' : valor)

  const tocarTipo = (tipo: Tipo) =>
    mudar((novos) => {
      if (novos.has('tipo', tipo)) novos.delete('tipo', tipo)
      else novos.append('tipo', tipo)
    })

  const limpar = () =>
    mudar((novos) => {
      novos.delete('tipo')
      novos.delete('receber')
    })

  const aReceber = (id: string) =>
    cobrancas.filter((c) => c.trabalho_id === id && !c.pago_em).reduce((soma, c) => soma + c.valor, 0)

  const termo = semAcento(busca.trim())
  // Tudo menos o status, para as abas mostrarem a contagem certa.
  const filtrados = trabalhos.filter((t) => {
    if (tipos.length > 0 && !t.tipos.some((tipo) => tipos.includes(tipo))) return false
    if (receber && aReceber(t.id) === 0) return false
    if (!termo) return true
    const cliente = clientes.find((c) => c.id === t.cliente_id)?.nome ?? ''
    return semAcento(`${t.nome} ${cliente}`).includes(termo)
  })

  // "Todos" deixa os arquivados de fora, a não ser que haja dinheiro a receber neles.
  const naAba = (t: Trabalho, aba: string) =>
    aba === 'todos' ? receber || t.status !== 'arquivado' : t.status === aba

  // No quadro as colunas já separam por status, então as abas somem.
  const visiveis = quadro ? filtrados : filtrados.filter((t) => naAba(t, status))

  const quantos = (aba: string) => filtrados.filter((t) => naAba(t, aba)).length

  const opcoesDeStatus = [
    { valor: 'todos', rotulo: 'Todos', quantidade: quantos('todos') },
    ...STATUS.map((s) => ({ valor: s, rotulo: PLURAL_STATUS[s], status: s, quantidade: quantos(s) })),
  ]

  /** Grava a nova ordem e o novo status, com a opção de desfazer. */
  function mudarStatus(ids: string[], trabalho: Trabalho, novo: Status) {
    const antes = visiveis.map((t) => t.id)
    reorganizar(ids, { id: trabalho.id, status: novo })
    avisar(`Status: ${NOME_STATUS[novo]}`, () => reorganizar(antes, { id: trabalho.id, status: trabalho.status }))
  }

  function mudarVisao(nova: string) {
    localStorage.setItem(VISAO, nova)
    setVisao(nova)
  }

  return (
    <>
      <header className="topo">
        <h1>Projetos</h1>
        {!celular && (
          <Escolhas
            nome="Visualização"
            unica
            opcoes={[
              { valor: 'grade', rotulo: 'Grade' },
              { valor: 'quadro', rotulo: 'Quadro' },
            ]}
            marcadas={[visao]}
            aoTocar={mudarVisao}
          />
        )}
      </header>

      <div className="filtros">
        <div className="filtros-linha">
          <label className="busca">
            <Search size={18} />
            <input
              type="search"
              placeholder="Buscar"
              aria-label="Buscar por projeto ou cliente"
              value={busca}
              onChange={(e) => definir('busca', e.target.value)}
            />
          </label>
          <PainelFiltros
            tipos={tipos}
            receber={receber}
            resultados={visiveis.length}
            aoTocarTipo={tocarTipo}
            aoTocarReceber={() => definir('receber', receber ? '' : '1')}
            aoLimpar={limpar}
          />
        </div>

        {celular ? (
          <div className="filtros-linha">
            <Seletor nome="Status" ativa={status} aoTocar={verStatus} opcoes={opcoesDeStatus} />
          </div>
        ) : (
          !quadro && <Abas nome="Status" ativa={status} aoTocar={verStatus} abas={opcoesDeStatus} />
        )}

        {(receber || tipos.length > 0) && (
          <div className="filtros-ativos">
            {receber && (
              <button type="button" className="escolha" onClick={() => definir('receber', '')}>
                A receber <X size={14} aria-label="remover" />
              </button>
            )}
            {tipos.map((tipo) => (
              <button key={tipo} type="button" className="escolha" onClick={() => tocarTipo(tipo as Tipo)}>
                {NOME_TIPO[tipo as Tipo]} <X size={14} aria-label="remover" />
              </button>
            ))}
            <button type="button" className="texto-botao" onClick={limpar}>
              Limpar
            </button>
          </div>
        )}
      </div>

      {trabalhos.length === 0 ? (
        <div className="vazio">
          <h2>Nenhum projeto</h2>
          <Link to="/novo" className="botao">
            Novo projeto
          </Link>
        </div>
      ) : visiveis.length === 0 ? (
        <div className="vazio">
          <h2>Nenhum projeto</h2>
          {(busca || receber || tipos.length > 0 || !celular) && (
            <button type="button" className="botao botao-contorno" onClick={() => setFiltros({}, { replace: true })}>
              Limpar filtros
            </button>
          )}
        </div>
      ) : quadro ? (
        <Quadro
          trabalhos={visiveis}
          aReceber={aReceber}
          aoSoltar={(ids, mudou) => {
            if (!mudou) return reorganizar(ids)
            mudarStatus(ids, mudou.trabalho, mudou.status)
          }}
        />
      ) : (
        <Grade
          trabalhos={visiveis}
          aReceber={aReceber}
          aoOrdenar={reorganizar}
          aoMover={
            celular
              ? (trabalho, novo) =>
                  mudarStatus(
                    visiveis.map((t) => t.id),
                    trabalho,
                    novo,
                  )
              : undefined
          }
        />
      )}
    </>
  )
}
