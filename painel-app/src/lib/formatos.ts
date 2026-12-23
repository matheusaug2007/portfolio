const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function paraISO(data: Date) {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

export const hoje = () => paraISO(new Date())

export function somarDias(dias: number) {
  const data = new Date()
  data.setDate(data.getDate() + dias)
  return paraISO(data)
}

const meioDia = (iso: string) => new Date(`${iso}T12:00:00`).getTime()

export const diasAte = (iso: string) => Math.round((meioDia(iso) - meioDia(hoje())) / 86_400_000)

export const diaEMes = (iso: string) => `${Number(iso.slice(8))} ${MESES[Number(iso.slice(5, 7)) - 1]}`

const NOMES_MES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

/** `mes` no formato "2026-12". */
export function nomeDoMes(mes: string) {
  const nome = NOMES_MES[Number(mes.slice(5, 7)) - 1]
  return `${nome[0].toUpperCase()}${nome.slice(1)} ${mes.slice(0, 4)}`
}

export const porExtenso = (iso: string) => `${Number(iso.slice(8))} de ${NOMES_MES[Number(iso.slice(5, 7)) - 1]}`

export const somarMeses = (mes: string, quantos: number) =>
  paraISO(new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + quantos, 1)).slice(0, 7)

/** Seis semanas começando no domingo, para o calendário não mudar de altura. */
export function celulasDoMes(mes: string): (string | null)[] {
  const ano = Number(mes.slice(0, 4))
  const numero = Number(mes.slice(5, 7))
  const vazias = new Date(ano, numero - 1, 1).getDay()
  const total = new Date(ano, numero, 0).getDate()
  return Array.from({ length: 42 }, (_, i) => {
    const dia = i - vazias + 1
    return dia >= 1 && dia <= total ? `${mes}-${String(dia).padStart(2, '0')}` : null
  })
}

export function dataCurta(iso: string) {
  const ano = iso.slice(0, 4) === hoje().slice(0, 4) ? '' : ` ${iso.slice(0, 4)}`
  return `${diaEMes(iso)}${ano}`
}

/** O dia (no fuso do aparelho) de um horário completo, como o de um pedido do site. */
export const diaDoPedido = (horario: string) => dataCurta(new Date(horario).toLocaleDateString('sv-SE'))

/** Há quantos dias (do calendário) um orçamento espera resposta. Com 2 dias ou mais, está parado. */
export function espera(horario: string, agora = new Date()) {
  const dias = Math.round((meioDia(paraISO(agora)) - meioDia(paraISO(new Date(horario)))) / 86_400_000)
  const texto = dias <= 0 ? 'chegou hoje' : `esperando há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
  return { dias: Math.max(0, dias), texto, parado: dias >= 2 }
}

export function quando(iso: string) {
  const dias = diasAte(iso)
  if (dias === 0) return 'hoje'
  if (dias === 1) return 'amanhã'
  if (dias === -1) return 'ontem'
  return dias > 0 ? `em ${dias} dias` : `há ${-dias} dias`
}

export function urgencia(iso: string): 'atrasado' | 'perto' | 'folga' {
  const dias = diasAte(iso)
  if (dias < 0) return 'atrasado'
  return dias <= 7 ? 'perto' : 'folga'
}

export function moeda(valor: number) {
  const casas = Number.isInteger(valor) ? 0 : 2
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })
}

/** Aceita "1.200,50", "1200,5", "1200.50" e "1.200". */
/** Máscara do campo de valor: o que se digita entra pelos centavos. "80000" → "800,00", "123456" → "1.234,56". */
export function mascaraValor(texto: string) {
  const centavos = Number(texto.replace(/\D/g, '').slice(0, 13))
  if (!centavos) return ''
  return (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function lerValor(texto: string) {
  const limpo = texto.replace(/[^\d.,]/g, '')
  if (limpo.includes(',')) return Number(limpo.replace(/\./g, '').replace(',', '.'))
  if (/\.\d{1,2}$/.test(limpo)) return Number(limpo)
  return Number(limpo.replace(/\./g, ''))
}

export const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** UUID para o banco. crypto.randomUUID não existe em http na rede local (teste pelo celular). */
export function novoId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** Tempo de resposta em segundos: 160 vira "0,16 s". */
export function segundos(ms: number) {
  if (ms < 10) return '< 0,01 s'
  return `${(ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} s`
}

export const velocidade = (ms: number) => (ms <= 500 ? 'rápido' : ms <= 2000 ? 'normal' : 'lento')

/** Lê o detalhe gravado pela conferência, como "HTTP 200 em 127ms". */
export function lerResposta(detalhe: string): { frase: string; ms?: number } {
  const partes = detalhe.match(/^HTTP (\d+) em (\d+)ms$/)
  if (!partes) return { frase: detalhe }
  const codigo = Number(partes[1])
  const ms = Number(partes[2])
  if (codigo === 404) return { frase: 'Página não encontrada (erro 404)' }
  if (codigo >= 500) return { frase: `O servidor deu erro (${codigo})` }
  if (codigo >= 400) return { frase: `O site recusou o acesso (erro ${codigo})` }
  return { frase: `Respondeu em ${segundos(ms)} · ${velocidade(ms)}`, ms }
}
