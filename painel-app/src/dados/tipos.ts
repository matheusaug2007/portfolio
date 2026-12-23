// Os nomes dos campos são os mesmos das colunas no banco (ver migracoes/).

export const TIPOS = ['cliente', 'profissional', 'pessoal', 'faculdade', 'igreja', 'modelo'] as const
export type Tipo = (typeof TIPOS)[number]

export const STATUS = ['ativo', 'pausado', 'finalizado', 'arquivado'] as const
export type Status = (typeof STATUS)[number]

export const NOME_TIPO: Record<Tipo, string> = {
  cliente: 'Cliente',
  profissional: 'Profissional',
  pessoal: 'Pessoal',
  faculdade: 'Faculdade',
  igreja: 'Igreja',
  modelo: 'Modelo',
}

export const NOME_STATUS: Record<Status, string> = {
  ativo: 'Ativo',
  pausado: 'Pausado',
  finalizado: 'Finalizado',
  arquivado: 'Arquivado',
}

export const PLURAL_STATUS: Record<Status, string> = {
  ativo: 'Ativos',
  pausado: 'Pausados',
  finalizado: 'Finalizados',
  arquivado: 'Arquivados',
}

export const HOSPEDAGENS = ['Netlify', 'Vercel', 'Outra'] as const

export interface Cliente {
  id: string
  nome: string
  contato: string
  observacoes: string
}

export interface Trabalho {
  id: string
  nome: string
  /** Vazio: o ícone vem do tipo. */
  icone: string
  tipos: Tipo[]
  status: Status
  cliente_id: string | null
  link_site: string
  link_repositorio: string
  hospedagem: string
  proximo_passo: string
  prazo: string | null
  observacoes: string
  /** Ordem dos cartões. */
  posicao: number
  atualizado_em: string
  monitorar: boolean
}

export interface Conversa {
  id: string
  cliente_id: string | null
  trabalho_id: string | null
  data: string
  anotacao: string
}

export interface Cobranca {
  id: string
  trabalho_id: string
  descricao: string
  valor: number
  vencimento: string | null
  pago_em: string | null
}

/** Lembrete ou anotação marcado num dia do calendário. */
export interface Lembrete {
  id: string
  titulo: string
  data: string
  /** "14:30". null: vale para o dia inteiro. */
  horario: string | null
  /** Em lembrete de vários dias (férias), o último dia. null ou ausente: um dia só. */
  ultimo_dia?: string | null
  anotacao: string
  trabalho_id: string | null
  tipo_id: string | null
  feito: boolean
}

/** Tipo de lembrete, com a cor que aparece no calendário. */
export interface TipoLembrete {
  id: string
  nome: string
  cor: string
  /** Só nos que vêm de outro lugar (projetos e Minhas contas), que não podem ser apagados. */
  chave: 'prazo' | 'cobranca' | 'conta' | null
  posicao: number
}

/** Conta pessoal a pagar (Minhas contas). Nada a ver com as cobranças dos projetos. */
export interface Conta {
  id: string
  nome: string
  valor: number
  vencimento: string
  repete_todo_mes: boolean
  anotacao: string
  /** null: ainda não foi paga. */
  paga_em: string | null
  /** A conta paga que gerou esta, quando ela nasceu de uma que repete. */
  veio_de: string | null
  /** O dia do mês em que ela vence (1 a 31). Guardado à parte para a do dia 31 não ficar no 28 depois de fevereiro. */
  dia_do_vencimento: number
  /** A categoria da conta (moradia, cartão...). null: sem categoria. */
  categoria_id: string | null
  /** Conta parcelada: o número desta parcela e o total ("3 de 12"). As duas null: sem parcelas. */
  parcela: number | null
  parcelas: number | null
}

export interface Categoria {
  id: string
  nome: string
  cor: string
  posicao: number
}

/** Dinheiro para acertar com uma pessoa. */
export interface Acerto {
  id: string
  pessoa: string
  valor: number
  /** true: eu devo à pessoa. false: a pessoa me deve. */
  eu_devo: boolean
  /** Até quando acertar. null: sem data. */
  data: string | null
  anotacao: string
  /** null: ainda em aberto. */
  acertado_em: string | null
  /** WhatsApp de quem me deve, para cobrar. Vazio: sem telefone. */
  telefone: string
}

export interface Verificacao {
  id: string
  trabalho_id: string
  tipo: 'site' | 'deploy' | 'erros' | 'visitas'
  estado: 'ok' | 'atencao' | 'erro' | 'sem_dados'
  detalhe: string
  verificado_em: string
}

export interface HistoricoVerificacao {
  trabalho_id: string
  tipo: Verificacao['tipo']
  estado: Verificacao['estado']
  /** No tipo site, o tempo de resposta em ms. */
  valor: number | null
  detalhe: string
  verificado_em: string
}

export const SITUACOES = ['novo', 'conversando', 'fechado', 'descartado'] as const
export type Situacao = (typeof SITUACOES)[number]

export const NOME_SITUACAO: Record<Situacao, string> = {
  novo: 'Novo',
  conversando: 'Conversando',
  fechado: 'Fechado',
  descartado: 'Descartado',
}

/** Pedido de orçamento feito pelo site. Só vira projeto quando você mandar. */
export interface Pedido {
  id: string
  nome: string
  contato: string
  mensagem: string
  anotacoes: string
  situacao: Situacao
  /** O projeto criado a partir dele, se houver. */
  trabalho_id: string | null
  recebido_em: string
}
