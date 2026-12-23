// Transforma os registros de visita nos números da tela. Sem nada de tela aqui.

export interface Registro {
  quando: string
  visitante: string
  acao: string
  detalhe: string
  origem: string
  aparelho: 'celular' | 'computador'
}

export interface Fatia {
  nome: string
  pessoas: number
  /** Quantas dessas pessoas chamaram você (WhatsApp, orçamento ou e-mail). */
  chamaram?: number
}

const SITE = 'https://www.matheuscode.dev.br/'

/** Nomes com acento dos links que o painel cria (o link só leva letras simples). */
const NOMES_DE_ORIGEM: Record<string, string> = {
  curriculo: 'Currículo',
  'cartao-de-visita': 'Cartão de visita',
  cartao: 'Cartão de visita',
  'qr-code': 'QR code',
  email: 'E-mail',
  'e-mail': 'E-mail',
}

/** O nome que aparece em "De onde vieram". Endereço de site fica como veio. */
export function nomeDaOrigem(origem: string) {
  if (!origem) return 'Link direto'
  if (NOMES_DE_ORIGEM[origem]) return NOMES_DE_ORIGEM[origem]
  if (origem.includes('.')) return origem
  const texto = origem.replace(/-/g, ' ')
  return texto[0].toUpperCase() + texto.slice(1)
}

/** Link do site que marca de onde a pessoa veio ("Cartão de visita" vira ?utm_source=cartao-de-visita). */
export function linkRastreavel(nome: string) {
  const marca = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return marca ? `${SITE}?utm_source=${marca}` : ''
}

export interface Barra {
  /** Texto curto embaixo da barra. */
  rotulo: string
  /** Texto completo, mostrado ao tocar. */
  completo: string
  pessoas: number
}

export const PERIODOS = [7, 30, 90] as const
export type Periodo = (typeof PERIODOS)[number]

const dia = (data: Date) => data.toLocaleDateString('sv-SE')

function diasAtras(agora: Date, quantos: number) {
  const data = new Date(agora)
  data.setHours(12, 0, 0, 0)
  data.setDate(data.getDate() - quantos)
  return data
}

const curto = (data: Date) => data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ')

const pessoasEm = (registros: Registro[]) => new Set(registros.map((r) => r.visitante)).size

/** Quantas pessoas diferentes há em cada grupo, do maior para o menor. */
function contarPor(registros: Registro[], nome: (r: Registro) => string): Fatia[] {
  const grupos = new Map<string, Set<string>>()
  for (const r of registros) {
    const chave = nome(r)
    grupos.set(chave, (grupos.get(chave) ?? new Set()).add(r.visitante))
  }
  return [...grupos]
    .map(([chave, pessoas]) => ({ nome: chave, pessoas: pessoas.size }))
    .sort((a, b) => b.pessoas - a.pessoas || a.nome.localeCompare(b.nome))
}

/** Uma barra por dia; em 90 dias, uma por semana, para dar para tocar. */
function linhaDoTempo(registros: Registro[], periodo: Periodo, agora: Date): Barra[] {
  const tamanho = periodo === 90 ? 7 : 1
  const quantas = Math.ceil(periodo / tamanho)
  return Array.from({ length: quantas }, (_, i) => {
    const fim = (quantas - 1 - i) * tamanho
    const comeco = Math.min(fim + tamanho - 1, periodo - 1)
    const dias = new Set(Array.from({ length: comeco - fim + 1 }, (_, j) => dia(diasAtras(agora, fim + j))))
    const primeiro = diasAtras(agora, comeco)
    return {
      rotulo: periodo === 7 ? primeiro.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') : curto(primeiro),
      completo:
        tamanho === 1
          ? primeiro.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
          : `${curto(primeiro)} a ${curto(diasAtras(agora, fim))}`,
      pessoas: pessoasEm(registros.filter((r) => dias.has(dia(new Date(r.quando))))),
    }
  })
}

export function resumir(todos: Registro[], periodo: Periodo, agora = new Date()) {
  const inicio = dia(diasAtras(agora, periodo - 1))
  const inicioAnterior = dia(diasAtras(agora, periodo * 2 - 1))
  const doDia = (r: Registro) => dia(new Date(r.quando))
  const registros = todos.filter((r) => doDia(r) >= inicio)
  const anteriores = todos.filter((r) => doDia(r) >= inicioAnterior && doDia(r) < inicio)
  // Só compara se a contagem já existia no período anterior inteiro.
  const comparavel = todos.some((r) => doDia(r) <= inicioAnterior)

  const pessoas = pessoasEm(registros)
  const quemFez = (...acoes: string[]) => pessoasEm(registros.filter((r) => acoes.includes(r.acao)))
  const quemChamou = new Set(registros.filter((r) => ['whatsapp', 'orcamento', 'email'].includes(r.acao)).map((r) => r.visitante))
  const chamaram = quemChamou.size

  const entradas = registros.filter((r) => r.acao === 'entrou')

  // Cada pessoa conta uma origem só: a da primeira vez no período.
  const primeiraEntrada = new Map<string, Registro>()
  for (const r of [...entradas].sort((a, b) => a.quando.localeCompare(b.quando))) {
    if (!primeiraEntrada.has(r.visitante)) primeiraEntrada.set(r.visitante, r)
  }

  const diasDe = new Map<string, Set<string>>()
  for (const r of todos) diasDe.set(r.visitante, (diasDe.get(r.visitante) ?? new Set()).add(doDia(r)))
  const voltaram = [...new Set(registros.map((r) => r.visitante))].filter((v) => diasDe.get(v)!.size > 1).length

  // Faixas de 3 horas: com poucas visitas, hora por hora não diz nada.
  const horarios: Barra[] = Array.from({ length: 8 }, (_, i) => ({
    rotulo: `${i * 3}h`,
    completo: `das ${i * 3}h às ${i * 3 + 3}h`,
    pessoas: pessoasEm(entradas.filter((r) => Math.floor(new Date(r.quando).getHours() / 3) === i)),
  }))
  const pico = horarios.reduce((melhor, h) => (h.pessoas > melhor.pessoas ? h : melhor))

  return {
    pessoas,
    diferenca: comparavel ? pessoas - pessoasEm(anteriores) : null,
    tempo: linhaDoTempo(registros, periodo, agora),
    caminho: [
      { nome: 'Entraram no site', pessoas },
      { nome: 'Viram seus projetos', pessoas: quemFez('viu_projetos', 'projeto') },
      { nome: 'Chegaram no contato', pessoas: quemFez('viu_contato', 'orcamento') },
      { nome: 'Chamaram você', pessoas: chamaram },
    ],
    contatos: [
      { nome: 'WhatsApp', pessoas: quemFez('whatsapp') },
      { nome: 'Orçamento', pessoas: quemFez('orcamento') },
      { nome: 'E-mail', pessoas: quemFez('email') },
    ],
    origens: contarPor([...primeiraEntrada.values()], (r) => nomeDaOrigem(r.origem))
      .slice(0, 6)
      .map((f) => ({ ...f, chamaram: [...primeiraEntrada.values()].filter((r) => nomeDaOrigem(r.origem) === f.nome && quemChamou.has(r.visitante)).length })),
    projetos: contarPor(registros.filter((r) => r.acao === 'projeto'), (r) => r.detalhe).slice(0, 6),
    celular: pessoasEm(registros.filter((r) => r.aparelho === 'celular')),
    voltaram,
    horarios,
    pico: pico.pessoas > 0 ? pico : null,
  }
}
