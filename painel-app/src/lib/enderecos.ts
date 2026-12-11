// O painel tem endereço próprio, separado do site. Em teste (computador local, prévia da
// Vercel) os dois ficam no mesmo endereço.
const NO_ENDERECO_PROPRIO = window.location.hostname === 'painel.matheuscode.dev.br'

export const SITE = NO_ENDERECO_PROPRIO ? 'https://www.matheuscode.dev.br' : window.location.origin

/** Um cookie visível ao site, para ele não contar as visitas de quem usa o painel. */
export function marcarComoDono() {
  if (!window.location.hostname.endsWith('matheuscode.dev.br')) return
  document.cookie = 'visita-dono=sim; Domain=matheuscode.dev.br; Path=/; Max-Age=34560000; Secure; SameSite=Lax'
}
