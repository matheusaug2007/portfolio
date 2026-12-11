// Função do Supabase (Edge Function) que manda o resumo do dia por e-mail: o que
// vence, o andamento dos projetos, orçamentos, dinheiro e como está cada site.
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
  /** Cor da bolinha ou da faixa à esquerda. */
  cor: string
}

interface Parte {
  nome: string
  linhas: Linha[]
}

interface Resumo {
  /** Atrasado ou vencendo hoje, em destaque. */
  hoje: Linha[]
  /** O resto, em listas curtas. */
  partes: Parte[]
  /** Quantas coisas pedem atenção hoje. */
  pendencias: number
  foraDoAr: number
}

// Cada lista mostra até isto; o resto fica no painel.
const MAXIMO = 5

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

/** "160ms" vira "0,16 s". */
const segundos = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} s`

/** Dia e mês no Brasil, como "11/12". */
const diaMes = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('pt-BR', {
    timeZone: FUSO,
    day: '2-digit',
    month: '2-digit',
  })

async function montarResumo(): Promise<Resumo> {
  const hoje = dataDeHoje()
  const semanaPassada = new Date(Date.now() - 7 * 86_400_000).toISOString()

  const [trabalhos, cobrancas, pedidos, verificacoes] = await Promise.all([
    supabase.from('trabalhos').select('id, nome, status, prazo, proximo_passo, monitorar').order('posicao'),
    supabase.from('cobrancas').select('trabalho_id, descricao, valor, vencimento, pago_em'),
    supabase
      .from('pedidos_orcamento')
      .select('id, nome, mensagem, situacao')
      .in('situacao', ['novo', 'conversando'])
      .neq('nome', '')
      .order('recebido_em'),
    supabase.from('verificacoes').select('trabalho_id, tipo, estado, detalhe'),
  ])
  // Com uma consulta falhando, é melhor não mandar nada do que dizer que está tudo em dia.
  const erro = trabalhos.error ?? cobrancas.error ?? pedidos.error ?? verificacoes.error
  if (erro) throw new Error(erro.message)

  const todos = trabalhos.data!
  const projeto = (id: string) => todos.find((t) => t.id === id)
  const link = (id: string) => `${PAINEL}#/projeto/${id}`
  const emAberto = todos.filter((t) => t.status === 'ativo' || t.status === 'pausado')
  const aReceber = cobrancas.data!.filter((c) => !c.pago_em)

  const prazos = [
    ...emAberto
      .filter((t) => t.prazo)
      .map((t) => ({
        dias: diasEntre(hoje, t.prazo),
        titulo: t.proximo_passo || 'Entrega',
        sobre: t.nome,
        link: link(t.id),
      })),
    ...aReceber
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

  // Projetos sem prazo também importam: o que falta fazer em cada um.
  const passos = (status: string, cor: string) =>
    emAberto
      .filter((t) => t.status === status && t.proximo_passo && !t.prazo)
      .map((t) => ({ titulo: t.nome, detalhe: t.proximo_passo, link: link(t.id), cor }))

  const dinheiro: Linha[] = [
    // As que vencem em até 30 dias já aparecem nos prazos.
    ...aReceber
      .filter((c) => !c.vencimento || diasEntre(hoje, c.vencimento) > 30)
      .map((c) => ({
        titulo: `A receber: ${moeda(Number(c.valor))}`,
        detalhe: [projeto(c.trabalho_id)?.nome, c.descricao].filter(Boolean).join(' · '),
        link: link(c.trabalho_id),
        cor: AMARELO,
      })),
    ...cobrancas.data!
      .filter((c) => c.pago_em && diasEntre(c.pago_em.slice(0, 10), hoje) <= 7)
      .map((c) => ({
        titulo: `Recebido: ${moeda(Number(c.valor))}`,
        detalhe: [projeto(c.trabalho_id)?.nome, c.descricao, `em ${diaMes(c.pago_em)}`].filter(Boolean).join(' · '),
        link: link(c.trabalho_id),
        cor: VERDE,
      })),
  ]

  const orcamentos: Linha[] = pedidos.data!.map((p) => ({
    titulo: p.nome,
    detalhe: `${p.situacao === 'novo' ? 'Sem resposta' : 'Em conversa'} · ${
      p.mensagem.length > 70 ? `${p.mensagem.slice(0, 70).trimEnd()}…` : p.mensagem
    }`,
    link: `${PAINEL}#/orcamentos/${p.id}`,
    cor: p.situacao === 'novo' ? AMARELO : CINZA,
  }))

  // Um por um, com o nome. Quem tem problema vem primeiro.
  let foraDoAr = 0
  let problemas = 0
  const sites = await Promise.all(
    todos
      .filter((t) => t.monitorar && t.status === 'ativo')
      .map(async (t) => {
        const doProjeto = verificacoes.data!.filter((v) => v.trabalho_id === t.id)
        const site = doProjeto.find((v) => v.tipo === 'site')
        const deploy = doProjeto.find((v) => v.tipo === 'deploy')

        // Só conta as linhas, sem trazê-las: uma semana passa do limite de 1000 da API.
        const contar = () =>
          supabase
            .from('historico_verificacoes')
            .select('*', { count: 'exact', head: true })
            .eq('tipo', 'site')
            .eq('trabalho_id', t.id)
            .gte('verificado_em', semanaPassada)
        const [conferencias, falhas] = await Promise.all([contar(), contar().eq('estado', 'erro')])

        const caiu = site?.estado === 'erro'
        const atencao = site?.estado === 'atencao' || deploy?.estado === 'erro'
        if (caiu) foraDoAr++
        if (caiu || atencao) problemas++

        const ms = site?.detalhe.match(/^HTTP \d+ em (\d+)ms$/)?.[1]
        const publicado = deploy?.detalhe.match(/em (\d\d\/\d\d)/)?.[1]
        const partes = [
          !site ? 'Ainda não conferido' : caiu ? `Fora do ar: ${site.detalhe}` : site.estado === 'ok' && ms ? `No ar, respondeu em ${segundos(Number(ms))}` : site.detalhe,
          conferencias.count && falhas.count !== null
            ? // Arredonda para baixo: com uma queda que seja, não aparece 100%.
              `${Math.floor(((conferencias.count - falhas.count) / conferencias.count) * 100)}% na semana`
            : '',
          deploy?.estado === 'erro' ? 'último deploy com erro' : publicado ? `publicado em ${publicado}` : '',
        ]
        return {
          titulo: t.nome,
          detalhe: partes.filter(Boolean).join(' · '),
          link: link(t.id),
          cor: caiu ? VERMELHO : atencao ? AMARELO : site ? VERDE : CINZA,
          ordem: caiu ? 0 : atencao ? 1 : 2,
        }
      }),
  )
  sites.sort((a, b) => a.ordem - b.ordem)

  const paraHoje = prazos.filter((p) => p.dias <= 0).map(linha)
  return {
    hoje: paraHoje,
    partes: [
      { nome: 'Próximos prazos', linhas: prazos.filter((p) => p.dias > 0 && p.dias <= 30).map(linha) },
      { nome: 'Orçamentos', linhas: orcamentos },
      { nome: 'Em andamento', linhas: passos('ativo', VERDE) },
      { nome: 'Pausados', linhas: passos('pausado', AMARELO) },
      { nome: 'Dinheiro', linhas: dinheiro },
      { nome: 'Seus sites', linhas: sites },
    ].filter((p) => p.linhas.length > 0),
    pendencias: paraHoje.length + pedidos.data!.filter((p) => p.situacao === 'novo').length + problemas,
    foraDoAr,
  }
}

function assuntoDe(r: Resumo) {
  const quantas = r.pendencias
  const dia = diaMes(new Date().toISOString())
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

  // O que é para hoje ganha um cartão com faixa colorida.
  const cartao = (l: Linha) =>
    `<a href="${escapar(l.link)}" style="${fonte};display:block;text-decoration:none;background:#f6f6f6;border-left:4px solid ${l.cor};border-radius:12px;padding:13px 16px;margin:0 0 8px;word-break:break-word">` +
    `<span style="display:block;font-size:16px;font-weight:600;color:#111111">${escapar(l.titulo)}</span>` +
    `<span style="display:block;font-size:13px;line-height:1.5;color:#666666;padding:2px 0 0">${escapar(l.detalhe)}</span></a>`

  // O resto vai em lista, para caber mais sem pesar.
  const lista = (linhas: Linha[]) => {
    const itens = linhas.slice(0, MAXIMO).map(
      (l, i) =>
        `<tr><td width="18" valign="top" style="padding:15px 0 0 14px${i ? ';border-top:1px solid #e8e8e8' : ''}"><div style="width:8px;height:8px;border-radius:50%;background:${l.cor}"></div></td>` +
        `<td style="padding:10px 14px 10px 4px${i ? ';border-top:1px solid #e8e8e8' : ''}"><a href="${escapar(l.link)}" style="${fonte};display:block;text-decoration:none;word-break:break-word">` +
        `<span style="display:block;font-size:15px;font-weight:600;color:#111111">${escapar(l.titulo)}</span>` +
        `<span style="display:block;font-size:13px;line-height:1.5;color:#666666">${escapar(l.detalhe)}</span></a></td></tr>`,
    )
    const resto = linhas.length - MAXIMO
    return (
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f6f6;border-radius:12px">${itens.join('')}</table>` +
      (resto > 0 ? `<div style="${fonte};font-size:13px;color:#8a8a8a;padding:6px 0 0">e mais ${resto} no painel</div>` : '')
    )
  }

  const parte = (nome: string, conteudo: string) =>
    `<tr><td style="padding:24px 28px 0"><div style="${rotulo}">${nome}</div>${conteudo}</td></tr>`
  const nada = (texto: string) => `<div style="${fonte};font-size:15px;color:#666666">${texto}</div>`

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
  ${r.partes.map((p) => parte(p.nome, lista(p.linhas))).join('')}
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
    `${nome.toUpperCase()}\n${linhas.slice(0, MAXIMO).map((l) => `- ${l.titulo}: ${l.detalhe}`).join('\n')}`
  return [
    r.hoje.length > 0 ? parte('Para hoje', r.hoje) : 'Nada atrasado nem vencendo hoje.',
    ...r.partes.map((p) => parte(p.nome, p.linhas)),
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
    const { assunto, frase } = assuntoDe(resumo)
    const erro = await mandarEmail(assunto, montarHtml(resumo, frase), montarTexto(resumo))
    if (erro) throw new Error(erro)
    return Response.json({ enviado: true })
  } catch (erro) {
    console.error(erro)
    return Response.json({ enviado: false }, { status: 500 })
  }
})
