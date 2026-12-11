// Função do Supabase (Edge Function) que manda o resumo do dia por e-mail: o que
// está atrasado ou vence, os pedidos de orçamento sem resposta e como estão os sites.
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

interface Linha {
  titulo: string
  detalhe: string
  link: string
  /** Cor da faixa à esquerda. */
  cor: string
}

interface Resumo {
  hoje: Linha[]
  semana: Linha[]
  orcamentos: Linha[]
  sites: Linha[]
  /** Frase dos sites: "5 de 5 no ar · 99% nos últimos 7 dias". */
  situacaoSites: string
  foraDoAr: number
}

const VERMELHO = '#d64545'
const AMARELO = '#d99a1c'
const VERDE = '#128c4a'
const CINZA = '#b8b8b8'

// Tudo que vem do banco passa por aqui antes de entrar no HTML.
const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const moeda = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** A data de hoje no Brasil, como "2026-12-11". O servidor roda em UTC. */
const dataDeHoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date())

const diasEntre = (de: string, ate: string) =>
  Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000)

function quando(dias: number) {
  if (dias === 0) return 'Vence hoje'
  if (dias === 1) return 'Vence amanhã'
  if (dias > 1) return `Vence em ${dias} dias`
  return dias === -1 ? 'Atrasado desde ontem' : `Atrasado há ${-dias} dias`
}

async function montarResumo(): Promise<Resumo> {
  const hoje = dataDeHoje()
  const semanaPassada = new Date(Date.now() - 7 * 86_400_000).toISOString()

  const [trabalhos, cobrancas, pedidos, verificacoes] = await Promise.all([
    supabase.from('trabalhos').select('id, nome, status, prazo, proximo_passo, monitorar').order('posicao'),
    supabase.from('cobrancas').select('trabalho_id, descricao, valor, vencimento').is('pago_em', null),
    supabase
      .from('pedidos_orcamento')
      .select('id, nome, mensagem')
      .eq('situacao', 'novo')
      .neq('nome', '')
      .order('recebido_em'),
    supabase.from('verificacoes').select('trabalho_id, tipo, estado, detalhe'),
  ])
  // Com uma consulta falhando, é melhor não mandar nada do que dizer que está tudo em dia.
  const erro = trabalhos.error ?? cobrancas.error ?? pedidos.error ?? verificacoes.error
  if (erro) throw new Error(erro.message)

  const projeto = (id: string) => trabalhos.data!.find((t) => t.id === id)
  const link = (id: string) => `${PAINEL}#/projeto/${id}`

  const prazos = [
    ...trabalhos.data!
      .filter((t) => t.prazo && (t.status === 'ativo' || t.status === 'pausado'))
      .map((t) => ({
        dias: diasEntre(hoje, t.prazo),
        titulo: t.proximo_passo || 'Entrega',
        sobre: t.nome,
        link: link(t.id),
      })),
    ...cobrancas.data!
      .filter((c) => c.vencimento)
      .map((c) => ({
        dias: diasEntre(hoje, c.vencimento),
        titulo: `Receber ${moeda(Number(c.valor))}`,
        sobre: [projeto(c.trabalho_id)?.nome, c.descricao].filter(Boolean).join(' · '),
        link: link(c.trabalho_id),
      })),
  ].sort((a, b) => a.dias - b.dias)

  const linha = (p: (typeof prazos)[number]): Linha => ({
    titulo: p.titulo,
    detalhe: [quando(p.dias), p.sobre].filter(Boolean).join(' · '),
    link: p.link,
    cor: p.dias < 0 ? VERMELHO : p.dias === 0 ? AMARELO : CINZA,
  })

  const monitorados = trabalhos.data!.filter((t) => t.monitorar && t.status === 'ativo')
  const ids = monitorados.map((t) => t.id)
  const doTipo = (tipo: string) =>
    verificacoes.data!.filter((v) => v.tipo === tipo && ids.includes(v.trabalho_id))
  const caidos = doTipo('site').filter((v) => v.estado === 'erro')
  const deploysComErro = doTipo('deploy').filter((v) => v.estado === 'erro')

  let situacaoSites = ''
  if (ids.length > 0) {
    const noAr = doTipo('site').filter((v) => v.estado === 'ok').length
    situacaoSites = `${noAr} de ${ids.length} no ar`

    // Só conta as linhas, sem trazê-las: uma semana passa do limite de 1000 da API.
    const contar = () =>
      supabase
        .from('historico_verificacoes')
        .select('*', { count: 'exact', head: true })
        .eq('tipo', 'site')
        .in('trabalho_id', ids)
        .gte('verificado_em', semanaPassada)
    const [todas, falhas] = await Promise.all([contar(), contar().eq('estado', 'erro')])
    if (todas.count && falhas.count !== null) {
      // Arredonda para baixo: com uma queda que seja, não aparece 100%.
      situacaoSites += ` · ${Math.floor(((todas.count - falhas.count) / todas.count) * 100)}% nos últimos 7 dias`
    }
  }

  return {
    hoje: prazos.filter((p) => p.dias <= 0).map(linha),
    semana: prazos.filter((p) => p.dias > 0 && p.dias <= 7).map(linha),
    orcamentos: pedidos.data!.map((p) => ({
      titulo: p.nome,
      detalhe: p.mensagem.length > 90 ? `${p.mensagem.slice(0, 90).trimEnd()}…` : p.mensagem,
      link: `${PAINEL}#/orcamentos/${p.id}`,
      cor: AMARELO,
    })),
    sites: [
      ...caidos.map((v) => ({
        titulo: `${projeto(v.trabalho_id)!.nome} está fora do ar`,
        detalhe: v.detalhe,
        link: link(v.trabalho_id),
        cor: VERMELHO,
      })),
      ...deploysComErro.map((v) => ({
        titulo: `Deploy com erro: ${projeto(v.trabalho_id)!.nome}`,
        detalhe: v.detalhe,
        link: link(v.trabalho_id),
        cor: AMARELO,
      })),
    ],
    situacaoSites,
    foraDoAr: caidos.length,
  }
}

function assuntoDe(r: Resumo) {
  const quantas = r.hoje.length + r.orcamentos.length + r.sites.length
  const dia = new Date().toLocaleDateString('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' })
  const bola = r.foraDoAr > 0 ? '🔴' : quantas > 0 ? '🟡' : '🟢'
  const frase = quantas === 0 ? 'tudo em dia' : quantas === 1 ? '1 coisa para hoje' : `${quantas} coisas para hoje`
  return { assunto: `${bola} Painel · ${dia} · ${frase}`, frase }
}

// E-mail usa tabelas e estilo em cada elemento: é o que os leitores de e-mail entendem.
// O desenho é o mesmo do e-mail de pedido de orçamento.
function montarHtml(r: Resumo, frase: string): string {
  const fonte = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"
  const rotulo = `${fonte};font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8a;padding:0 0 8px`
  const data = new Date().toLocaleDateString('pt-BR', { timeZone: FUSO, dateStyle: 'full' })

  const cartao = (l: Linha) =>
    `<a href="${escapar(l.link)}" style="${fonte};display:block;text-decoration:none;background:#f6f6f6;border-left:4px solid ${l.cor};border-radius:12px;padding:13px 16px;margin:0 0 8px;word-break:break-word">` +
    `<span style="display:block;font-size:16px;font-weight:600;color:#111111">${escapar(l.titulo)}</span>` +
    `<span style="display:block;font-size:13px;line-height:1.5;color:#666666;padding:2px 0 0">${escapar(l.detalhe)}</span></a>`

  const parte = (nome: string, conteudo: string) =>
    `<tr><td style="padding:24px 28px 0"><div style="${rotulo}">${nome}</div>${conteudo}</td></tr>`
  const nada = (texto: string) => `<div style="${fonte};font-size:15px;color:#666666">${texto}</div>`

  const sites = r.situacaoSites
    ? parte(
        'Sites',
        r.sites.map(cartao).join('') +
          cartao({
            titulo: r.situacaoSites,
            detalhe: r.sites.length === 0 ? 'Nenhum deploy com erro' : 'Veja os detalhes no painel',
            link: PAINEL,
            cor: r.sites.length === 0 ? VERDE : CINZA,
          }),
      )
    : ''

  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0f0f0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f0">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
  <tr><td style="background:#0a0a0a;padding:28px">
    <div style="${fonte};font-size:13px;color:#a3a3a3;padding:0 0 8px">Resumo do dia · ${escapar(frase)}</div>
    <div style="${fonte};font-size:26px;line-height:1.25;font-weight:700;color:#ffffff">Bom dia, Matheus!</div>
    <div style="${fonte};font-size:13px;color:#a3a3a3;padding:8px 0 0">${escapar(data)}</div>
  </td></tr>
  ${parte('Para hoje', r.hoje.length > 0 ? r.hoje.map(cartao).join('') : nada('Nada atrasado nem vencendo hoje.'))}
  ${r.semana.length > 0 ? parte('Próximos 7 dias', r.semana.map(cartao).join('')) : ''}
  ${r.orcamentos.length > 0 ? parte('Orçamentos sem resposta', r.orcamentos.map(cartao).join('')) : ''}
  ${sites}
  <tr><td style="padding:26px 28px 28px">
    <a href="${PAINEL}" style="${fonte};display:block;background:#0a0a0a;color:#ffffff;text-decoration:none;text-align:center;font-size:16px;font-weight:600;padding:15px 20px;border-radius:999px">Abrir o painel</a>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

/** Versão sem formatação, para quem não mostra HTML. */
function montarTexto(r: Resumo): string {
  const parte = (nome: string, linhas: Linha[]) =>
    linhas.length > 0 ? `${nome}\n${linhas.map((l) => `- ${l.titulo} (${l.detalhe})`).join('\n')}` : ''
  return [
    parte('PARA HOJE', r.hoje) || 'Nada atrasado nem vencendo hoje.',
    parte('PRÓXIMOS 7 DIAS', r.semana),
    parte('ORÇAMENTOS SEM RESPOSTA', r.orcamentos),
    parte('SITES', r.sites),
    r.situacaoSites ? `Sites: ${r.situacaoSites}` : '',
    `Abrir o painel: ${PAINEL}`,
  ].filter(Boolean).join('\n\n')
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
    const { assunto, frase } = assuntoDe(resumo)
    const erro = await mandarEmail(assunto, montarHtml(resumo, frase), montarTexto(resumo))
    if (erro) throw new Error(erro)
    return Response.json({ enviado: true })
  } catch (erro) {
    console.error(erro)
    return Response.json({ enviado: false }, { status: 500 })
  }
})
