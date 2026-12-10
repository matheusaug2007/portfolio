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
