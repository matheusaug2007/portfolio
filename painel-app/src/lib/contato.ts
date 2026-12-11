const soDigitos = (texto: string) => texto.replace(/\D/g, '')

/** "5544999071031" vira "(44) 99907-1031". Se não reconhecer o formato, devolve como veio. */
export function formatarTelefone(guardado: string) {
  const digitos = soDigitos(guardado)
  const nacional = digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos
  if (nacional.length === 11) return `(${nacional.slice(0, 2)}) ${nacional.slice(2, 7)}-${nacional.slice(7)}`
  if (nacional.length === 10) return `(${nacional.slice(0, 2)}) ${nacional.slice(2, 6)}-${nacional.slice(6)}`
  return guardado
}

/** Devolve o número como o site usa (55 + DDD + número), ou null se for inválido. */
export function lerTelefone(texto: string) {
  const digitos = soDigitos(texto)
  const nacional = digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos
  return nacional.length === 10 || nacional.length === 11 ? `55${nacional}` : null
}

// Mesma regra que o site usa para aceitar o valor (content.js).
export const emailValido = (texto: string) => /^[^@\s]+@[^@\s]+$/.test(texto)
export const linkHttpsValido = (texto: string) => /^https:\/\/\S+$/i.test(texto)

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? ''

const escapar = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Troca o nome antigo pelo novo dentro de um texto, só quando é a palavra inteira.
 * Vale para o nome completo e para o primeiro nome, numa passada só: assim "Ana Lima"
 * virando "Maria Ana Lima" não troca o "Ana" de novo.
 */
export function trocarNome(texto: string, antigo: string, novo: string) {
  if (!antigo || antigo === novo) return texto
  const nomes = [...new Set([antigo, primeiroNome(antigo)])].filter(Boolean).sort((a, b) => b.length - a.length)
  const regra = new RegExp(`(?<![\\p{L}])(${nomes.map(escapar).join('|')})(?![\\p{L}])`, 'gu')
  return texto.replace(regra, (achado) => (achado === antigo ? novo : primeiroNome(novo)))
}
