// Fase 1: os dados vivem só na memória e voltam ao exemplo quando a página recarrega.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { hoje, novoId } from '../lib/formatos'
import { clientesExemplo, cobrancasExemplo, conversasExemplo, trabalhosExemplo } from './exemplo'
import { STATUS, type Cliente, type Cobranca, type Conversa, type Status, type Trabalho } from './tipos'

export type NovoTrabalho = Omit<Trabalho, 'id' | 'atualizado_em'>

interface Dados {
  clientes: Cliente[]
  trabalhos: Trabalho[]
  conversas: Conversa[]
  cobrancas: Cobranca[]
  criarTrabalho: (dados: NovoTrabalho) => string
  atualizarTrabalho: (id: string, mudancas: Partial<NovoTrabalho>) => void
  /** Põe esses projetos na ordem dada, sem mexer nos outros, e pode trocar o status de um. */
  reorganizar: (ids: string[], mudanca?: { id: string; status: Status }) => void
  criarCliente: (dados: Omit<Cliente, 'id'>) => string
  atualizarCliente: (id: string, mudancas: Partial<Omit<Cliente, 'id'>>) => void
  criarConversa: (dados: Omit<Conversa, 'id'>) => void
  criarCobranca: (dados: Omit<Cobranca, 'id' | 'pago_em'>) => void
  alternarPagamento: (id: string) => void
}

const Contexto = createContext<Dados | null>(null)

export function ProvedorDados({ children }: { children: ReactNode }) {
  const [clientes, setClientes] = useState(clientesExemplo)
  // A ordem da lista é a ordem dos cartões. Começa por status e prazo, e o arraste muda.
  const [trabalhos, setTrabalhos] = useState(() =>
    [...trabalhosExemplo].sort(
      (a, b) =>
        STATUS.indexOf(a.status) - STATUS.indexOf(b.status) || (a.prazo ?? '9').localeCompare(b.prazo ?? '9'),
    ),
  )
  const [conversas, setConversas] = useState(conversasExemplo)
  const [cobrancas, setCobrancas] = useState(cobrancasExemplo)

  const valor = useMemo<Dados>(
    () => ({
      clientes,
      trabalhos,
      conversas,
      cobrancas,
      criarTrabalho(dados) {
        const id = novoId()
        setTrabalhos((lista) => [{ ...dados, id, atualizado_em: hoje() }, ...lista])
        return id
      },
      atualizarTrabalho(id, mudancas) {
        setTrabalhos((lista) =>
          lista.map((t) => (t.id === id ? { ...t, ...mudancas, atualizado_em: hoje() } : t)),
        )
      },
      reorganizar(ids, mudanca) {
        setTrabalhos((lista) => {
          const fila = ids.map((id) => lista.find((t) => t.id === id)!)
          let proximo = 0
          return lista
            .map((t) => (ids.includes(t.id) ? fila[proximo++] : t))
            .map((t) => (t.id === mudanca?.id ? { ...t, status: mudanca.status, atualizado_em: hoje() } : t))
        })
      },
      criarCliente(dados) {
        const id = novoId()
        setClientes((lista) => [...lista, { ...dados, id }])
        return id
      },
      atualizarCliente(id, mudancas) {
        setClientes((lista) => lista.map((c) => (c.id === id ? { ...c, ...mudancas } : c)))
      },
      criarConversa(dados) {
        setConversas((lista) => [{ ...dados, id: novoId() }, ...lista])
      },
      criarCobranca(dados) {
        setCobrancas((lista) => [...lista, { ...dados, id: novoId(), pago_em: null }])
      },
      alternarPagamento(id) {
        setCobrancas((lista) =>
          lista.map((c) => (c.id === id ? { ...c, pago_em: c.pago_em ? null : hoje() } : c)),
        )
      },
    }),
    [clientes, trabalhos, conversas, cobrancas],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useDados() {
  const dados = useContext(Contexto)
  if (!dados) throw new Error('useDados precisa estar dentro de ProvedorDados')
  return dados
}
