// Função do Supabase (Edge Function) que manda o resumo do dia por e-mail: um recado
// curto e um cartão para cada assunto (sites, dinheiro, prazos e orçamentos).
// Publicar como função "resumo-diario" no projeto Supabase "portfolio".
//
// Quem chama é o agendamento, toda manhã, com o cabeçalho x-segredo igual ao
// segredo CONFERIR_SEGREDO. A função não devolve nenhum dado do painel.
//
// Usa os mesmos segredos dos outros avisos: RESEND_API_KEY e EMAIL_AVISO.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const PAINEL = 'https://www.matheuscode.dev.br/painel/'
const FUSO = 'America/Sao_Paulo'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

type Situacao = 'ok' | 'atencao' | 'erro'

interface Cartao {
  icone: string
  nome: string
  situacao: Situacao
  /** A frase principal do cartão. */
  texto: string
  /** Detalhes, um por linha. */
  detalhes: string[]
  link: string
  cor: string
}

interface Resumo {
  /** O recado em texto, uma frase por assunto. */
  recado: string[]
  cartoes: Cartao[]
}

const MARCA: Record<Situacao, string> = { ok: '✅', atencao: '⚠️', erro: '❌' }

// Tudo que vem do banco passa por aqui antes de entrar no HTML.
const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const moeda = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** A data de hoje no Brasil, como "2026-12-11". O servidor roda em UTC. */
const dataDeHoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date())

const diasEntre = (de: string, ate: string) =>
  Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000)

/** "hoje", "amanhã", "segunda-feira" ou "há 3 dias". */
function quando(data: string, dias: number) {
  if (dias === 0) return 'hoje'
  if (dias === 1) return 'amanhã'
  if (dias === -1) return 'ontem'
  if (dias < 0) return `há ${-dias} dias`
  return new Date(`${data}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: FUSO, weekday: 'long' })
}

/** "A", "A e B" ou "A, B e C". */
const juntar = (nomes: string[]) =>
  nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`

/** No máximo três linhas no cartão; o resto fica no painel. */
const ateTres = (linhas: string[]) =>
  linhas.length > 3 ? [...linhas.slice(0, 3), `e mais ${linhas.length - 3} no painel`] : linhas

async function montarResumo(): Promise<Resumo> {
  const hoje = dataDeHoje()

  const [trabalhos, cobrancas, pedidos, verificacoes] = await Promise.all([
    supabase.from('trabalhos').select('id, nome, status, prazo, proximo_passo, monitorar').order('posicao'),
    supabase.from('cobrancas').select('trabalho_id, valor, vencimento').is('pago_em', null).order('vencimento'),
    supabase.from('pedidos_orcamento').select('id, nome').eq('situacao', 'novo').neq('nome', '').order('recebido_em'),
    supabase.from('verificacoes').select('trabalho_id, tipo, estado, detalhe'),
  ])
  // Com uma consulta falhando, é melhor não mandar nada do que dizer que está tudo em dia.
  const erro = trabalhos.error ?? cobrancas.error ?? pedidos.error ?? verificacoes.error
  if (erro) throw new Error(erro.message)

  const nomeDe = (id: string) => trabalhos.data!.find((t) => t.id === id)?.nome ?? 'um projeto'
  const recado: string[] = []

  // Sites
  const monitorados = trabalhos.data!.filter((t) => t.monitorar && t.status === 'ativo').map((t) => t.id)
  const comErro = (tipo: string) =>
    verificacoes.data!.filter((v) => v.tipo === tipo && v.estado === 'erro' && monitorados.includes(v.trabalho_id))
  const caidos = comErro('site').map((v) => nomeDe(v.trabalho_id))
  const deploys = comErro('deploy').map((v) => nomeDe(v.trabalho_id))
  const sites: Cartao = {
    icone: '🌐',
    nome: 'Sites',
    situacao: caidos.length ? 'erro' : deploys.length ? 'atencao' : 'ok',
    texto: caidos.length
      ? `Fora do ar: ${juntar(caidos)}`
      : deploys.length
        ? `Deploy com erro: ${juntar(deploys)}`
        : 'Todos no ar',
    detalhes: caidos.length && deploys.length ? [`Deploy com erro: ${juntar(deploys)}`] : [],
    link: PAINEL,
    cor: '#14b8a6',
  }
  if (caidos.length) {
    recado.push(`Comece pelos sites: ${juntar(caidos)} ${caidos.length === 1 ? 'está' : 'estão'} fora do ar.`)
  }
  if (deploys.length) recado.push(`O último deploy de ${juntar(deploys)} deu erro.`)

  // Dinheiro: o que está atrasado ou vence em até 7 dias.
  const contas = cobrancas.data!
    .filter((c) => c.vencimento)
    .map((c) => ({ ...c, dias: diasEntre(hoje, c.vencimento), valor: Number(c.valor), projeto: nomeDe(c.trabalho_id) }))
    .filter((c) => c.dias <= 7)
  const aCobrar = contas.filter((c) => c.dias <= 0)
  const dinheiro: Cartao = {
    icone: '💰',
    nome: 'Dinheiro',
    situacao: aCobrar.length ? 'atencao' : 'ok',
    texto: aCobrar.length
      ? `${moeda(aCobrar.reduce((soma, c) => soma + c.valor, 0))} para cobrar`
      : contas.length
        ? 'Nada atrasado'
        : 'Nada para cobrar nesta semana',
    detalhes: ateTres(
      contas.map((c) => `${moeda(c.valor)} · ${c.projeto} · ${c.dias < 0 ? 'atrasado' : 'vence'} ${quando(c.vencimento, c.dias)}`),
    ),
    link: PAINEL,
    cor: '#10b981',
  }
  for (const c of aCobrar.slice(0, 2)) {
    recado.push(
      `Cobre ${moeda(c.valor)} de ${c.projeto}, que ${c.dias === 0 ? 'vence hoje' : `venceu ${quando(c.vencimento, c.dias)}`}.`,
    )
  }

  // Prazos dos projetos: atrasados e os próximos 7 dias.
  const entregas = trabalhos.data!
    .filter((t) => t.prazo && (t.status === 'ativo' || t.status === 'pausado'))
    .map((t) => ({ ...t, dias: diasEntre(hoje, t.prazo), tarefa: t.proximo_passo || 'Entrega' }))
    .filter((t) => t.dias <= 7)
    .sort((a, b) => a.dias - b.dias)
  const urgentes = entregas.filter((t) => t.dias <= 0)
  const prazos: Cartao = {
    icone: '📅',
    nome: 'Prazos',
    situacao: urgentes.length ? 'atencao' : 'ok',
    texto: urgentes.length
      ? urgentes.length === 1 ? '1 pede atenção hoje' : `${urgentes.length} pedem atenção hoje`
      : entregas.length ? 'Nada para hoje' : 'Nenhum prazo nesta semana',
    detalhes: ateTres(
      entregas.map((t) => `${t.tarefa} · ${t.nome} · ${t.dias < 0 ? 'atrasado ' : ''}${quando(t.prazo, t.dias)}`),
    ),
    link: `${PAINEL}#/calendario`,
    cor: '#3b82f6',
  }
  for (const t of urgentes.slice(0, 2)) {
    recado.push(
      t.dias === 0 ? `Hoje é dia de: ${t.tarefa} (${t.nome}).` : `${t.nome} está atrasado: o prazo era ${quando(t.prazo, t.dias)}.`,
    )
  }

  // Orçamentos sem resposta
  const esperando = pedidos.data!.map((p) => p.nome)
  const orcamentos: Cartao = {
    icone: '💬',
    nome: 'Orçamentos',
    situacao: esperando.length ? 'atencao' : 'ok',
    texto: esperando.length
      ? esperando.length === 1 ? '1 pessoa esperando resposta' : `${esperando.length} pessoas esperando resposta`
      : 'Ninguém esperando resposta',
    detalhes: ateTres(esperando),
    link: esperando.length === 1 ? `${PAINEL}#/orcamentos/${pedidos.data![0].id}` : `${PAINEL}#/orcamentos`,
    cor: '#8b5cf6',
  }
  if (esperando.length) {
    recado.push(
      `${juntar(esperando.slice(0, 3))} ${esperando.length === 1 ? 'pediu um orçamento e ainda não teve' : 'pediram orçamento e ainda não tiveram'} resposta.`,
    )
  }

  // Dia sem pendência: o recado diz isso e adianta o que vem.
  if (recado.length === 0) {
    recado.push('Dia tranquilo: nada atrasado, ninguém esperando resposta e seus sites estão no ar.')
    const proximo = entregas[0]
    if (proximo) recado.push(`O próximo prazo é ${quando(proximo.prazo, proximo.dias)}: ${proximo.tarefa} (${proximo.nome}).`)
  } else if (!caidos.length) {
    recado.push('Os sites estão todos no ar.')
  }

  return { recado, cartoes: [sites, dinheiro, prazos, orcamentos] }
}

/** A faixa colorida e o assunto saem da situação dos cartões. */
function situacaoGeral(r: Resumo) {
  const pontos = r.cartoes.filter((c) => c.situacao !== 'ok').length
  const frase = pontos === 0 ? 'Tudo em dia' : pontos === 1 ? 'Atenção em 1 ponto' : `Atenção em ${pontos} pontos`
  if (r.cartoes.some((c) => c.situacao === 'erro')) return { frase, bola: '🔴', fundo: '#f87171', letra: '#450a0a' }
  if (pontos > 0) return { frase, bola: '🟡', fundo: '#fbbf24', letra: '#78350f' }
  return { frase, bola: '🟢', fundo: '#34d399', letra: '#064e3b' }
}

function assuntoDe(r: Resumo) {
  const geral = situacaoGeral(r)
  const dia = new Date().toLocaleDateString('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' })
  return `${geral.bola} Painel · ${dia} · ${geral.frase.toLowerCase()}`
}

// E-mail usa tabelas e estilo em cada elemento: é o que os leitores de e-mail entendem.
function montarHtml(r: Resumo): string {
  const fonte = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"
  const geral = situacaoGeral(r)
  const data = new Date().toLocaleDateString('pt-BR', { timeZone: FUSO, dateStyle: 'full' })

  const cartao = (c: Cartao) =>
    `<tr><td style="padding:10px 0 0">
    <a href="${escapar(c.link)}" style="text-decoration:none">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-left:5px solid ${c.cor};border-radius:12px">
    <tr>
      <td width="40" valign="top" style="padding:16px 0 16px 14px;font-size:24px">${c.icone}</td>
      <td valign="top" style="${fonte};padding:15px 10px;word-break:break-word">
        <div style="font-size:15px;font-weight:700;color:#111827">${c.nome}</div>
        <div style="font-size:14px;line-height:1.5;color:#374151">${escapar(c.texto)}</div>
        ${c.detalhes.map((d) => `<div style="font-size:12px;line-height:1.6;color:#6b7280">${escapar(d)}</div>`).join('')}
      </td>
      <td width="34" align="right" style="padding:0 16px 0 0;font-size:20px">${MARCA[c.situacao]}</td>
    </tr>
    </table>
    </a>
  </td></tr>`

  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6">
<tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
  <tr><td align="center" style="${fonte};background:#4f46e5;border-radius:14px 14px 0 0;padding:28px 20px">
    <div style="font-size:22px;font-weight:700;color:#ffffff">Bom dia, Matheus! ☀️</div>
    <div style="font-size:13px;color:#e0e7ff;padding:6px 0 0">${escapar(data)}</div>
  </td></tr>
  <tr><td align="center" style="${fonte};background:${geral.fundo};padding:13px 20px;font-size:15px;font-weight:700;color:${geral.letra}">${geral.bola} ${geral.frase}</td></tr>
  <tr><td style="${fonte};background:#ffffff;border-radius:0 0 14px 14px;padding:18px 22px;font-size:15px;line-height:1.65;color:#1f2937">
    ${r.recado.map(escapar).join(' ')}
  </td></tr>
  ${r.cartoes.map(cartao).join('')}
  <tr><td style="padding:18px 0 0">
    <a href="${PAINEL}" style="${fonte};display:block;background:#4f46e5;color:#ffffff;text-decoration:none;text-align:center;font-size:16px;font-weight:600;padding:15px 20px;border-radius:12px">Abrir o painel</a>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

/** Versão sem formatação, para quem não mostra HTML. */
function montarTexto(r: Resumo): string {
  return [
    r.recado.join(' '),
    ...r.cartoes.map((c) => [`${MARCA[c.situacao]} ${c.nome}: ${c.texto}`, ...c.detalhes.map((d) => `- ${d}`)].join('\n')),
    `Abrir o painel: ${PAINEL}`,
  ].join('\n\n')
}

/** Manda o e-mail pelo Resend. Devolve o motivo quando não consegue. */
async function mandarEmail(assunto: string, html: string, texto: string): Promise<string | null> {
  const chave = Deno.env.get('RESEND_API_KEY')
  const para = Deno.env.get('EMAIL_AVISO')
  if (!chave || !para) return 'faltam os segredos RESEND_API_KEY e EMAIL_AVISO'
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: `Bearer ${chave}`,
        'Content-Type': 'application/json',
        'User-Agent': 'PainelMatheus/1.0',
      },
      // Sem domínio próprio no Resend, o remetente é este e só chega no e-mail da conta.
      body: JSON.stringify({ from: 'Painel <onboarding@resend.dev>', to: [para], subject: assunto, html, text: texto }),
    })
    return r.ok ? null : `Resend respondeu ${r.status}: ${await r.text()}`
  } catch {
    return 'não deu para falar com o Resend'
  }
}

Deno.serve(async (req) => {
  const segredo = Deno.env.get('CONFERIR_SEGREDO')
  if (!segredo || req.headers.get('x-segredo') !== segredo) {
    return Response.json({ erro: 'não autorizado' }, { status: 401 })
  }

  try {
    const resumo = await montarResumo()
    const erro = await mandarEmail(assuntoDe(resumo), montarHtml(resumo), montarTexto(resumo))
    if (erro) throw new Error(erro)
    return Response.json({ enviado: true })
  } catch (erro) {
    console.error(erro)
    return Response.json({ enviado: false }, { status: 500 })
  }
})
