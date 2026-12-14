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
  /** Só nos dois que vêm dos projetos, que não podem ser apagados. */
  chave: 'prazo' | 'cobranca' | null
  posicao: number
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
