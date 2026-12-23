// A tela muda na hora e o banco é gravado logo atrás, uma operação por vez.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAvisar } from '../componentes/Avisos'
import { Espera } from '../componentes/Espera'
import { ajustarEdicao, alternar, contasDepoisDoCarregar, ehDuplicata } from '../lib/contas'
import { hoje, novoId } from '../lib/formatos'
import { supabase } from '../lib/supabase'
import type { Acerto, Categoria, Cliente, Cobranca, Conta, Conversa, HistoricoVerificacao, Lembrete, Pedido, Status, TipoLembrete, Trabalho, Verificacao } from './tipos'

export type NovoTrabalho = Omit<Trabalho, 'id' | 'posicao' | 'atualizado_em'>

// Só estas colunas são gravadas pelo formulário. O resto é do banco ou do arraste.
const COLUNAS = [
  'nome',
  'icone',
  'tipos',
  'status',
  'cliente_id',
  'link_site',
  'link_repositorio',
  'hospedagem',
  'proximo_passo',
  'prazo',
  'observacoes',
  'monitorar',
] as const

const soColunas = (dados: Partial<NovoTrabalho>) =>
  Object.fromEntries(COLUNAS.filter((c) => c in dados).map((c) => [c, dados[c]])) as Partial<NovoTrabalho>

interface Base {
  clientes: Cliente[]
  trabalhos: Trabalho[]
  conversas: Conversa[]
  cobrancas: Cobranca[]
  verificacoes: Verificacao[]
  /** Pedidos de orçamento, do mais novo para o mais antigo. */
  pedidos: Pedido[]
  lembretes: Lembrete[]
  tiposLembrete: TipoLembrete[]
  /** Minhas contas: o financeiro pessoal. */
  contas: Conta[]
  acertos: Acerto[]
  /** As categorias das contas. */
  categorias: Categoria[]
  /** Não deu para buscar as contas ou os acertos: a tela mostra um aviso em vez de "nenhuma conta". */
  contasFalhou: boolean
  /** Conferências de site dos últimos 7 dias, da mais antiga para a mais nova. */
  historico: HistoricoVerificacao[]
}

interface Dados extends Base {
  criarTrabalho: (dados: NovoTrabalho) => string
  atualizarTrabalho: (id: string, mudancas: Partial<NovoTrabalho>) => void
  /** Apaga o projeto e, junto, as conversas e o monitoramento dele. */
  apagarTrabalho: (id: string) => void
  /** Põe esses projetos na ordem dada, sem mexer nos outros, e pode trocar o status de um. */
  reorganizar: (ids: string[], mudanca?: { id: string; status: Status }) => void
  criarCliente: (dados: Omit<Cliente, 'id'>) => string
  atualizarCliente: (id: string, mudancas: Partial<Omit<Cliente, 'id'>>) => void
  criarConversa: (dados: Omit<Conversa, 'id'>) => void
  criarCobranca: (dados: Omit<Cobranca, 'id' | 'pago_em'>) => void
  alternarPagamento: (id: string) => void
  criarLembrete: (dados: Omit<Lembrete, 'id'>) => void
  atualizarLembrete: (id: string, mudancas: Partial<Omit<Lembrete, 'id'>>) => void
  apagarLembrete: (id: string) => void
  /** Devolve o código do tipo novo. */
  criarTipo: (nome: string, cor: string) => string
  atualizarTipo: (id: string, mudancas: Partial<Pick<TipoLembrete, 'nome' | 'cor'>>) => void
  /** Os lembretes desse tipo continuam, sem tipo. */
  apagarTipo: (id: string) => void
  criarConta: (dados: Omit<Conta, 'id' | 'paga_em' | 'veio_de' | 'dia_do_vencimento'>) => void
  criarCategoria: (nome: string, cor: string) => string
  atualizarCategoria: (id: string, mudancas: Partial<Pick<Categoria, 'nome' | 'cor'>>) => void
  apagarCategoria: (id: string) => void
  atualizarConta: (id: string, mudancas: Partial<Omit<Conta, 'id'>>) => void
  apagarConta: (id: string) => void
  /** Paga ou reabre. Ao pagar uma que repete, cria a do mês seguinte; ao reabrir, apaga essa se ainda não foi paga. */
  alternarConta: (id: string) => void
  criarAcerto: (dados: Omit<Acerto, 'id' | 'acertado_em'>) => void
  atualizarAcerto: (id: string, mudancas: Partial<Omit<Acerto, 'id'>>) => void
  apagarAcerto: (id: string) => void
  alternarAcerto: (id: string) => void
  atualizarPedido: (id: string, mudancas: Partial<Pick<Pedido, 'situacao' | 'anotacoes' | 'trabalho_id'>>) => void
  apagarPedido: (id: string) => void
  /** Cria o cliente e o projeto a partir do pedido e devolve o código do projeto. */
  virarProjeto: (id: string) => string | null
  /** Busca tudo de novo no banco. */
  recarregar: () => Promise<void>
  /** Manda o Supabase conferir os sites agora e busca o resultado. */
  conferirAgora: () => Promise<boolean>
}

// O histórico só alimenta os gráficos: se falhar (ou a tabela ainda não existir), o painel abre sem ele.
async function carregarHistorico(): Promise<HistoricoVerificacao[]> {
  const desde = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const linhas: HistoricoVerificacao[] = []
  // A API entrega no máximo 1000 linhas por vez, e uma semana pode ter mais que isso.
  for (let de = 0; de < 10_000; de += 1000) {
    const { data, error } = await supabase
      .from('historico_verificacoes')
      .select('trabalho_id, tipo, estado, valor, detalhe, verificado_em')
      .eq('tipo', 'site')
      .gte('verificado_em', desde)
      // Do mais novo para o mais velho: se bater no teto, sobram os recentes.
      .order('verificado_em', { ascending: false })
      .range(de, de + 999)
    if (error) {
      console.warn(error)
      return []
    }
    linhas.push(...(data as HistoricoVerificacao[]))
    if (data.length < 1000) break
  }
  return linhas.reverse()
}

// Se falhar (ou o SQL ainda não tiver sido rodado), o resto do painel abre normalmente.
async function carregarPedidos(): Promise<Pedido[]> {
  const { data, error } = await supabase
    .from('pedidos_orcamento')
    .select('id, nome, contato, mensagem, anotacoes, situacao, trabalho_id, recebido_em')
    .neq('nome', '')
    .order('recebido_em', { ascending: false })
  if (error) {
    console.warn(error)
    return []
  }
  return data as Pedido[]
}

// Mesma ideia: sem a tabela de lembretes, o painel abre sem eles.
async function carregarLembretes(): Promise<Lembrete[]> {
  // Todas as colunas: assim a lista não some se o SQL dos tipos ainda não tiver sido rodado.
  const { data, error } = await supabase.from('lembretes').select('*').order('data')
  if (error) {
    console.warn(error)
    return []
  }
  // O banco devolve "14:30:00".
  return (data as Lembrete[]).map((l) => ({ ...l, horario: l.horario?.slice(0, 5) ?? null }))
}

async function carregarTipos(): Promise<TipoLembrete[]> {
  const { data, error } = await supabase.from('tipos_lembrete').select('*').order('posicao')
  if (error) {
    console.warn(error)
    return []
  }
  return data as TipoLembrete[]
}

// Minhas contas: se a busca falhar (ou faltar a tabela), o painel abre sem elas e avisa na aba.
// Devolve null quando falha. O banco devolve o valor (numeric) como texto.
async function carregarContas(): Promise<Conta[] | null> {
  const { data, error } = await supabase.from('contas').select('*').order('vencimento')
  if (error) {
    console.warn(error)
    return null
  }
  return (data as Conta[]).map((c) => ({
    ...c,
    valor: Number(c.valor),
    dia_do_vencimento: c.dia_do_vencimento ?? Number(c.vencimento.slice(8)),
    // Antes da migração das categorias e parcelas, essas colunas não existem.
    categoria_id: c.categoria_id ?? null,
    parcela: c.parcela ?? null,
    parcelas: c.parcelas ?? null,
  }))
}

async function carregarAcertos(): Promise<Acerto[] | null> {
  const { data, error } = await supabase.from('acertos').select('*').order('criado_em')
  if (error) {
    console.warn(error)
    return null
  }
  return (data as Acerto[]).map((a) => ({ ...a, valor: Number(a.valor), telefone: a.telefone ?? '' }))
}

async function carregarCategorias(): Promise<Categoria[]> {
  const { data, error } = await supabase.from('categorias').select('*').order('posicao')
  if (error) {
    console.warn(error)
    return []
  }
  return data as Categoria[]
}

async function carregar(): Promise<Base> {
  const [clientes, trabalhos, conversas, cobrancas, verificacoes, historico, pedidos, lembretes, tiposLembrete, contas, acertos, categorias] = await Promise.all([
    supabase.from('clientes').select('*').order('nome'),
    supabase.from('trabalhos').select('*').order('posicao').order('atualizado_em', { ascending: false }),
    supabase.from('conversas').select('*').order('data', { ascending: false }),
    supabase.from('cobrancas').select('*'),
    supabase.from('verificacoes').select('*'),
    carregarHistorico(),
    carregarPedidos(),
    carregarLembretes(),
    carregarTipos(),
    carregarContas(),
    carregarAcertos(),
    carregarCategorias(),
  ])
  const erro = clientes.error ?? trabalhos.error ?? conversas.error ?? cobrancas.error ?? verificacoes.error
  if (erro) throw erro
  return {
    clientes: clientes.data as Cliente[],
    trabalhos: trabalhos.data as Trabalho[],
    conversas: conversas.data as Conversa[],
    cobrancas: cobrancas.data as Cobranca[],
    verificacoes: verificacoes.data as Verificacao[],
    historico,
    pedidos,
    lembretes,
    tiposLembrete,
    contas: contas ?? [],
    acertos: acertos ?? [],
    categorias,
    contasFalhou: contas === null || acertos === null,
  }
}

const trocar = <T extends { id: string }>(lista: T[], id: string, mudancas: Partial<NoInfer<T>>) =>
  lista.map((item) => (item.id === id ? { ...item, ...mudancas } : item))

const Contexto = createContext<Dados | null>(null)

export function ProvedorDados({ children }: { children: ReactNode }) {
  const avisar = useAvisar()
  const [base, setBase] = useState<Base | null>(null)
  const [falhou, setFalhou] = useState(false)
  // Cópia sempre atual: o "Desfazer" é chamado depois que a tela já mudou.
  const atual = useRef<Base>({ clientes: [], trabalhos: [], conversas: [], cobrancas: [], verificacoes: [], historico: [], pedidos: [], lembretes: [], tiposLembrete: [], contas: [], acertos: [], categorias: [], contasFalhou: false })
  const fila = useRef(Promise.resolve())
  const pendentes = useRef(0)
  const gravacoes = useRef(0)

  const recarregar = useCallback(async () => {
    setFalhou(false)
    try {
      for (;;) {
        await fila.current
        const antes = gravacoes.current
        const nova = await carregar()
        // Se algo foi gravado enquanto carregava, o que veio já está velho.
        if (antes !== gravacoes.current) continue
        // Se só as contas falharam, a tela mantém as que já tinha em vez de esvaziar.
        const velha = atual.current
        atual.current = {
          ...nova,
          contas: contasDepoisDoCarregar(velha.contas, nova.contas, nova.contasFalhou),
          acertos: contasDepoisDoCarregar(velha.acertos, nova.acertos, nova.contasFalhou),
        }
        setBase(atual.current)
        return
      }
    } catch (erro) {
      console.error(erro)
      setFalhou(true)
    }
  }, [])

  useEffect(() => {
    recarregar()
    // Ao voltar para o painel, busca o que mudou em outro aparelho.
    const aoVoltar = () => document.visibilityState === 'visible' && recarregar()
    // Fechar a página no meio de uma gravação pede confirmação.
    const aoSair = (evento: BeforeUnloadEvent) => pendentes.current > 0 && evento.preventDefault()
    document.addEventListener('visibilitychange', aoVoltar)
    window.addEventListener('beforeunload', aoSair)
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar)
      window.removeEventListener('beforeunload', aoSair)
    }
  }, [recarregar])

  const acoes = useMemo(() => {
    function mudar(mudancas: Partial<Base>) {
      atual.current = { ...atual.current, ...mudancas }
      setBase(atual.current)
    }

    function gravar(operacao: () => PromiseLike<{ error: unknown }>) {
      gravacoes.current++
      pendentes.current++
      fila.current = fila.current.then(async () => {
        try {
          const { error } = await operacao()
          if (error) throw error
        } catch (erro) {
          console.error(erro)
          avisar('Não foi possível salvar', undefined, true)
          recarregar()
        } finally {
          pendentes.current--
        }
      })
    }

    const acoes: Omit<Dados, keyof Base> = {
      criarTrabalho(dados) {
        const id = novoId()
        // Projeto novo entra na frente.
        const posicao = Math.min(1, ...atual.current.trabalhos.map((t) => t.posicao)) - 1
        const campos = soColunas(dados) as NovoTrabalho
        const novo = { ...campos, id, posicao, atualizado_em: new Date().toISOString() }
        mudar({ trabalhos: [novo, ...atual.current.trabalhos] })
        gravar(() => supabase.from('trabalhos').insert({ ...campos, id, posicao }))
        return id
      },
      atualizarTrabalho(id, mudancas) {
        const campos = soColunas(mudancas)
        mudar({ trabalhos: trocar(atual.current.trabalhos, id, campos) })
        gravar(() => supabase.from('trabalhos').update(campos).eq('id', id))
      },
      apagarTrabalho(id) {
        // O banco apaga junto o que é só deste projeto; a tela faz o mesmo.
        const outros = <T extends { trabalho_id: string | null }>(lista: T[]) => lista.filter((i) => i.trabalho_id !== id)
        mudar({
          trabalhos: atual.current.trabalhos.filter((t) => t.id !== id),
          conversas: outros(atual.current.conversas),
          verificacoes: outros(atual.current.verificacoes),
          historico: outros(atual.current.historico),
          // Pedido de orçamento e lembrete continuam guardados, só perdem a ligação.
          lembretes: atual.current.lembretes.map((l) => (l.trabalho_id === id ? { ...l, trabalho_id: null } : l)),
          pedidos: atual.current.pedidos.map((p) => (p.trabalho_id === id ? { ...p, trabalho_id: null } : p)),
        })
        gravar(() => supabase.from('trabalhos').delete().eq('id', id))
      },
      reorganizar(ids, mudanca) {
        const lista = atual.current.trabalhos
        const fixos = ids.filter((id) => lista.some((t) => t.id === id))
        const naOrdem = fixos.map((id) => lista.find((t) => t.id === id)!)
        let proximo = 0
        const nova = lista
          .map((t) => (fixos.includes(t.id) ? naOrdem[proximo++] : t))
          .map((t, i) => ({
            ...t,
            posicao: i + 1,
            status: t.id === mudanca?.id ? mudanca.status : t.status,
          }))
        mudar({ trabalhos: nova })
        if (mudanca) {
          gravar(() => supabase.from('trabalhos').update({ status: mudanca.status }).eq('id', mudanca.id))
        }
        gravar(() => supabase.rpc('ordenar_trabalhos', { ids: nova.map((t) => t.id) }))
      },
      criarCliente(dados) {
        const id = novoId()
        mudar({ clientes: [...atual.current.clientes, { ...dados, id }] })
        gravar(() => supabase.from('clientes').insert({ ...dados, id }))
        return id
      },
      atualizarCliente(id, mudancas) {
        mudar({ clientes: trocar(atual.current.clientes, id, mudancas) })
        gravar(() => supabase.from('clientes').update(mudancas).eq('id', id))
      },
      criarConversa(dados) {
        const conversa = { ...dados, id: novoId() }
        mudar({ conversas: [conversa, ...atual.current.conversas] })
        gravar(() => supabase.from('conversas').insert(conversa))
      },
      criarCobranca(dados) {
        const cobranca = { ...dados, id: novoId(), pago_em: null }
        mudar({ cobrancas: [...atual.current.cobrancas, cobranca] })
        gravar(() => supabase.from('cobrancas').insert(cobranca))
      },
      alternarPagamento(id) {
        const cobranca = atual.current.cobrancas.find((c) => c.id === id)
        if (!cobranca) return
        const pago_em = cobranca.pago_em ? null : hoje()
        mudar({ cobrancas: trocar(atual.current.cobrancas, id, { pago_em }) })
        gravar(() => supabase.from('cobrancas').update({ pago_em }).eq('id', id))
      },
      criarLembrete(dados) {
        const lembrete = { ...dados, id: novoId() }
        mudar({ lembretes: [...atual.current.lembretes, lembrete] })
        // Lembrete de um dia não manda "ultimo_dia": funciona mesmo antes do SQL da coluna rodar.
        const { ultimo_dia, ...linha } = lembrete
        const fila: Record<string, unknown> = ultimo_dia ? { ...linha, ultimo_dia } : linha
        gravar(() => supabase.from('lembretes').insert(fila))
      },
      atualizarLembrete(id, mudancas) {
        const antes = atual.current.lembretes.find((l) => l.id === id)
        mudar({ lembretes: trocar(atual.current.lembretes, id, mudancas) })
        // Mesma ideia: "ultimo_dia" só vai quando a edição mexe nele e há período agora ou antes.
        // (Marcar como feito não mexe: o período continua.)
        const { ultimo_dia, ...resto } = mudancas
        const mexeu = 'ultimo_dia' in mudancas && (ultimo_dia || antes?.ultimo_dia)
        const enviar: Record<string, unknown> = mexeu ? { ...resto, ultimo_dia: ultimo_dia ?? null } : resto
        gravar(() => supabase.from('lembretes').update(enviar).eq('id', id))
      },
      apagarLembrete(id) {
        mudar({ lembretes: atual.current.lembretes.filter((l) => l.id !== id) })
        gravar(() => supabase.from('lembretes').delete().eq('id', id))
      },
      criarTipo(nome, cor) {
        const id = novoId()
        const posicao = Math.max(0, ...atual.current.tiposLembrete.map((t) => t.posicao)) + 1
        mudar({ tiposLembrete: [...atual.current.tiposLembrete, { id, nome, cor, chave: null, posicao }] })
        gravar(() => supabase.from('tipos_lembrete').insert({ id, nome, cor, posicao }))
        return id
      },
      atualizarTipo(id, mudancas) {
        mudar({ tiposLembrete: trocar(atual.current.tiposLembrete, id, mudancas) })
        gravar(() => supabase.from('tipos_lembrete').update(mudancas).eq('id', id))
      },
      apagarTipo(id) {
        mudar({
          tiposLembrete: atual.current.tiposLembrete.filter((t) => t.id !== id),
          lembretes: atual.current.lembretes.map((l) => (l.tipo_id === id ? { ...l, tipo_id: null } : l)),
        })
        gravar(() => supabase.from('tipos_lembrete').delete().eq('id', id))
      },
      criarCategoria(nome, cor) {
        const id = novoId()
        const posicao = Math.max(0, ...atual.current.categorias.map((c) => c.posicao)) + 1
        mudar({ categorias: [...atual.current.categorias, { id, nome, cor, posicao }] })
        gravar(() => supabase.from('categorias').insert({ id, nome, cor, posicao }))
        return id
      },
      atualizarCategoria(id, mudancas) {
        mudar({ categorias: trocar(atual.current.categorias, id, mudancas) })
        gravar(() => supabase.from('categorias').update(mudancas).eq('id', id))
      },
      apagarCategoria(id) {
        // O banco deixa as contas sem categoria; a tela faz o mesmo.
        mudar({
          categorias: atual.current.categorias.filter((c) => c.id !== id),
          contas: atual.current.contas.map((c) => (c.categoria_id === id ? { ...c, categoria_id: null } : c)),
        })
        gravar(() => supabase.from('categorias').delete().eq('id', id))
      },
      criarConta(dados) {
        const conta = { ...dados, id: novoId(), paga_em: null, veio_de: null, dia_do_vencimento: Number(dados.vencimento.slice(8)) }
        mudar({ contas: [...atual.current.contas, conta] })
        gravar(() => supabase.from('contas').insert(conta))
      },
      atualizarConta(id, mudancas) {
        const conta = atual.current.contas.find((c) => c.id === id)
        if (conta) mudancas = ajustarEdicao(conta, mudancas)
        mudar({ contas: trocar(atual.current.contas, id, mudancas) })
        gravar(() => supabase.from('contas').update(mudancas).eq('id', id))
      },
      apagarConta(id) {
        // A do mês seguinte continua, só perde a ligação (o banco faz o mesmo).
        const restantes = atual.current.contas.filter((c) => c.id !== id)
        mudar({ contas: restantes.map((c) => (c.veio_de === id ? { ...c, veio_de: null } : c)) })
        gravar(() => supabase.from('contas').delete().eq('id', id))
      },
      alternarConta(id) {
        const { contas, criada, apagada } = alternar(atual.current.contas, id, hoje(), novoId())
        if (contas === atual.current.contas) return
        const paga_em = contas.find((c) => c.id === id)!.paga_em
        mudar({ contas })
        gravar(() => supabase.from('contas').update({ paga_em }).eq('id', id))
        if (criada) {
          gravar(async () => {
            const resposta = await supabase.from('contas').insert(criada)
            // Outro aparelho já criou a do mês seguinte: não é erro, só busca a lista de novo.
            if (!ehDuplicata(resposta.error)) return resposta
            recarregar()
            return { error: null }
          })
        }
        if (apagada) gravar(() => supabase.from('contas').delete().eq('id', apagada))
      },
      criarAcerto(dados) {
        const acerto = { ...dados, id: novoId(), acertado_em: null }
        mudar({ acertos: [...atual.current.acertos, acerto] })
        gravar(() => supabase.from('acertos').insert(acerto))
      },
      atualizarAcerto(id, mudancas) {
        mudar({ acertos: trocar(atual.current.acertos, id, mudancas) })
        gravar(() => supabase.from('acertos').update(mudancas).eq('id', id))
      },
      apagarAcerto(id) {
        mudar({ acertos: atual.current.acertos.filter((a) => a.id !== id) })
        gravar(() => supabase.from('acertos').delete().eq('id', id))
      },
      alternarAcerto(id) {
        const acerto = atual.current.acertos.find((a) => a.id === id)
        if (!acerto) return
        const acertado_em = acerto.acertado_em ? null : hoje()
        mudar({ acertos: trocar(atual.current.acertos, id, { acertado_em }) })
        gravar(() => supabase.from('acertos').update({ acertado_em }).eq('id', id))
      },
      atualizarPedido(id, mudancas) {
        mudar({ pedidos: trocar(atual.current.pedidos, id, mudancas) })
        gravar(() => supabase.from('pedidos_orcamento').update(mudancas).eq('id', id))
      },
      apagarPedido(id) {
        mudar({ pedidos: atual.current.pedidos.filter((p) => p.id !== id) })
        gravar(() => supabase.from('pedidos_orcamento').delete().eq('id', id))
      },
      virarProjeto(id) {
        const pedido = atual.current.pedidos.find((p) => p.id === id)
        if (!pedido) return null
        const cliente_id = acoes.criarCliente({ nome: pedido.nome, contato: pedido.contato, observacoes: '' })
        const trabalho_id = acoes.criarTrabalho({
          nome: pedido.nome,
          icone: '',
          tipos: ['cliente'],
          status: 'ativo',
          cliente_id,
          link_site: '',
          link_repositorio: '',
          hospedagem: '',
          proximo_passo: '',
          prazo: null,
          observacoes: pedido.anotacoes,
          monitorar: false,
        })
        acoes.criarConversa({
          cliente_id,
          trabalho_id,
          // O dia em que o pedido chegou, no fuso de quem está olhando.
          data: new Date(pedido.recebido_em).toLocaleDateString('sv-SE'),
          anotacao: `Pedido pelo site: ${pedido.mensagem}`,
        })
        acoes.atualizarPedido(id, { situacao: 'fechado', trabalho_id })
        return trabalho_id
      },
      recarregar,
      async conferirAgora() {
        // Espera o que ainda está sendo salvo, como um "monitorar" recém-ligado.
        await fila.current
        const { error } = await supabase.functions.invoke('conferir-sites')
        if (error) {
          console.error(error)
          return false
        }
        await recarregar()
        return true
      },
    }
    return acoes
  }, [avisar, recarregar])

  const valor = useMemo(() => base && { ...base, ...acoes }, [base, acoes])

  if (!valor) return <Espera falhou={falhou} tentar={recarregar} />
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useDados() {
  const dados = useContext(Contexto)
  if (!dados) throw new Error('useDados precisa estar dentro de ProvedorDados')
  return dados
}
