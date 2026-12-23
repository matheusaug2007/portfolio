// Cobrança pelo WhatsApp: monta o link com a mensagem pronta. Nada é enviado sozinho.
// Só "import type" e formatos, para os testes rodarem direto no Node.
import type { Acerto } from '../dados/tipos'
import { moeda, porExtenso } from './formatos.ts'

/** O link do WhatsApp para cobrar um acerto em aberto de "me devem"; null quando não dá para cobrar. */
export function linkDeCobranca(acerto: Acerto): string | null {
  if (acerto.eu_devo || acerto.acertado_em) return null
  const digitos = acerto.telefone.replace(/\D/g, '')
  if (digitos.length < 10 || digitos.length > 13) return null
  // Com DDD e sem o código do país (10 ou 11 dígitos), entra o 55 do Brasil.
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos
  const primeiroNome = acerto.pessoa.trim().split(/\s+/)[0]
  const ate = acerto.data ? ` até ${porExtenso(acerto.data)}` : ''
  const texto = `Oi, ${primeiroNome}! Passando para lembrar dos ${moeda(acerto.valor)} que combinamos${ate}. Obrigado!`
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

/** Máscara do campo de telefone: "11912345678" → "(11) 91234-5678". */
export function mascaraTelefone(texto: string) {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  if (d.length === 0) return ''
  if (d.length <= 2) return `(${d}`
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}
