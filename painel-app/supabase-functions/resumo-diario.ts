// Função do Supabase (Edge Function) que manda o resumo do dia por e-mail: um recado
// curto, o que precisa ser resolvido, o que vem nos próximos dias, quem visitou o site
// ontem e como estão os sites.
// Segue o desenho do e-mail de pedido de orçamento (função "avisar-orcamento").
// Publicar como função "resumo-diario" no projeto Supabase "portfolio".
//
// Quem chama é o agendamento, toda manhã, com o cabeçalho x-segredo igual ao
// segredo CONFERIR_SEGREDO. A função não devolve nenhum dado do painel.
//
// Usa os mesmos segredos dos outros avisos: RESEND_API_KEY e EMAIL_AVISO.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const PAINEL = 'https://painel.matheuscode.dev.br/painel/'
const FUSO = 'America/Sao_Paulo'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

/** Uma coisa para resolver hoje. */
interface Pendencia {
  tipo: string
  cor: string
  titulo: string
  detalhe: string
  link: string
  /** Como ela entra no recado: "cobrar R$ 300,00 de Fulano". */
  acao: string
}

interface Resumo {
  titulo: string
  recado: string
  pendencias: Pendencia[]
  proximos: { quando: string; texto: string }[]
  /** Quem passou pelo portfólio ontem. null quando não deu para ler. */
  visitas: { titulo: string; detalhe: string } | null
  sites: { nome: string; noAr: boolean }[]
  /** Botão verde para responder o orçamento mais antigo, quando a pessoa deixou telefone. */
  whatsapp: { nome: string; endereco: string } | null
}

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

/** "15 jan". */
const diaMes = (data: string) =>
  new Date(`${data}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: FUSO, day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ')

/** "A", "A e B" ou "A, B e C". */
const juntar = (nomes: string[]) =>
  nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Link do WhatsApp quando o contato é um telefone com DDD; senão, null. */
function linkWhatsApp(contato: string, nome: string): string | null {
  if (contato.includes('@')) return null
  const digitos = contato.replace(/\D/g, '')
  if (digitos.length < 10) return null
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos
  const ola = `Olá, ${nome.split(' ')[0]}! Recebi seu pedido de orçamento pelo site.`
  return `https://wa.me/${numero}?text=${encodeURIComponent(ola)}`
}

/** O que aconteceu no portfólio ontem, em uma ou duas frases. */
async function visitasDeOntem(hoje: string): Promise<Resumo['visitas']> {
  // O Brasil não tem mais horário de verão: o dia sempre começa às -03:00.
  const fimDeOntem = new Date(`${hoje}T00:00:00-03:00`)
  const { data, error } = await supabase
    .from('visitas')
    .select('visitante, acao, detalhe, origem')
    .gte('quando', new Date(fimDeOntem.getTime() - 86_400_000).toISOString())
    .lt('quando', fimDeOntem.toISOString())
    .order('id')
  // As visitas são um extra: se falhar, o resto do resumo ainda vai.
  if (error) {
    console.error(error.message)
    return null
  }

  const pessoas = (filtro: (v: NonNullable<typeof data>[number]) => boolean) => new Set(data.filter(filtro).map((v) => v.visitante)).size
  const total = pessoas(() => true)
  if (total === 0) return { titulo: 'Ninguém entrou ontem', detalhe: 'Que tal compartilhar o link hoje?' }

  /** O valor que aparece para mais gente. */
  const campeao = (valores: string[]) =>
    [...new Set(valores)].sort((a, b) => valores.filter((v) => v === b).length - valores.filter((v) => v === a).length)[0]

  const frases: string[] = []
  const origem = campeao(data.filter((v) => v.acao === 'entrou' && v.origem).map((v) => v.origem))
  if (origem) {
    const dali = pessoas((v) => v.acao === 'entrou' && v.origem === origem)
    frases.push(dali === total ? `Vieram do ${origem}.` : `${dali} ${dali === 1 ? 'veio' : 'vieram'} do ${origem}.`)
  }
  const projeto = campeao(data.filter((v) => v.acao === 'projeto').map((v) => v.detalhe))
  if (projeto) frases.push(`O projeto mais aberto foi ${projeto}.`)
  const chamaram = pessoas((v) => ['whatsapp', 'orcamento', 'email'].includes(v.acao))
  frases.push(
    chamaram === 0
      ? 'Ninguém chegou a chamar você.'
      : chamaram === 1 ? '1 pessoa chamou você.' : `${chamaram} pessoas chamaram você.`,
  )

  return { titulo: total === 1 ? '1 pessoa entrou' : `${total} pessoas entraram`, detalhe: frases.join(' ') }
}

/** Lembretes do calendário a fazer, até daqui a 7 dias. */
async function lembretesAbertos(hoje: string) {
  // "*" e não a lista de colunas: assim funciona antes e depois da coluna ultimo_dia existir.
  const { data, error } = await supabase
    .from('lembretes')
    .select('*')
    .eq('feito', false)
    .order('data')
    .order('horario', { nullsFirst: true })
  // Se falhar, o resto do resumo ainda vai.
  if (error) {
    console.error(error.message)
    return []
  }
  return data
    .map((l) => ({
      titulo: l.titulo as string,
      data: l.data as string,
      dias: diasEntre(hoje, l.data),
      horario: ((l.horario as string | null) ?? '').slice(0, 5),
      /** Vários dias (férias): o último dia. */
      ate: (l.ultimo_dia as string | null | undefined) ?? null,
    }))
    // Vários dias: aparece antes de começar e no primeiro dia; no meio e depois, não vira pendência.
    .filter((l) => !l.ate || l.dias >= 0)
    .filter((l) => l.dias <= 7)
}

/** Minhas contas: contas não pagas e acertos em aberto com data, até daqui a 7 dias. */
async function financeiroPessoal(hoje: string) {
  const [contas, acertos] = await Promise.all([
    supabase.from('contas').select('nome, valor, vencimento').is('paga_em', null).order('vencimento'),
    supabase.from('acertos').select('pessoa, valor, eu_devo, data').is('acertado_em', null).not('data', 'is', null).order('data'),
  ])
  // Se falhar (ou o SQL das tabelas ainda não tiver sido rodado), o resto do resumo ainda vai.
  if (contas.error) console.error(contas.error.message)
  if (acertos.error) console.error(acertos.error.message)
  const dasContas = (contas.data ?? []).map((c) => ({
    conta: true,
    nome: c.nome as string,
    eu_devo: true,
    valor: moeda(Number(c.valor)),
    data: c.vencimento as string,
    dias: diasEntre(hoje, c.vencimento),
  }))
  const dosAcertos = (acertos.data ?? []).map((a) => ({
    conta: false,
    nome: a.pessoa as string,
    eu_devo: a.eu_devo as boolean,
    valor: moeda(Number(a.valor)),
    data: a.data as string,
    dias: diasEntre(hoje, a.data),
  }))
  return [...dasContas, ...dosAcertos].filter((item) => item.dias <= 7).sort((a, b) => a.dias - b.dias)
}

async function montarResumo(): Promise<Resumo> {
  const hoje = dataDeHoje()

  const [trabalhos, cobrancas, pedidos, verificacoes] = await Promise.all([
    supabase.from('trabalhos').select('id, nome, status, prazo, proximo_passo, monitorar').order('posicao'),
    supabase.from('cobrancas').select('trabalho_id, valor, vencimento').is('pago_em', null).order('vencimento'),
    supabase.from('pedidos_orcamento').select('id, nome, contato, recebido_em').eq('situacao', 'novo').neq('nome', '').order('recebido_em'),
    supabase.from('verificacoes').select('trabalho_id, tipo, estado'),
  ])
  // Com uma consulta falhando, é melhor não mandar nada do que dizer que está tudo em dia.
  const erro = trabalhos.error ?? cobrancas.error ?? pedidos.error ?? verificacoes.error
  if (erro) throw new Error(erro.message)

  const nomeDe = (id: string) => trabalhos.data!.find((t) => t.id === id)?.nome ?? 'um projeto'
  const comErro = (id: string, tipo: string) =>
    verificacoes.data!.some((v) => v.trabalho_id === id && v.tipo === tipo && v.estado === 'erro')

  const monitorados = trabalhos.data!.filter((t) => t.monitorar && t.status === 'ativo')
  const sites = monitorados.map((t) => ({ nome: t.nome as string, noAr: !comErro(t.id, 'site') }))

  // Cobranças e prazos de hoje, atrasados ou dos próximos 7 dias.
  const contas = cobrancas.data!
    .filter((c) => c.vencimento)
    .map((c) => ({ data: c.vencimento as string, dias: diasEntre(hoje, c.vencimento), valor: moeda(Number(c.valor)), projeto: nomeDe(c.trabalho_id) }))
    .filter((c) => c.dias <= 7)
  const entregas = trabalhos.data!
    .filter((t) => t.prazo && (t.status === 'ativo' || t.status === 'pausado'))
    .map((t) => ({ data: t.prazo as string, dias: diasEntre(hoje, t.prazo), projeto: t.nome as string, tarefa: (t.proximo_passo || 'Entrega') as string }))
    .filter((t) => t.dias <= 7)
    .sort((a, b) => a.dias - b.dias)
  const lembretes = await lembretesAbertos(hoje)
  // Orçamento novo e há quanto tempo espera. Com 2 dias ou mais, está parado: vai para o topo.
  const esperando = pedidos.data!.map((p) => {
    const dia = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date(p.recebido_em))
    const dias = Math.max(0, diasEntre(dia, hoje))
    const espera = dias === 0 ? 'Chegou hoje.' : dias === 1 ? 'Esperando desde ontem.' : `Esperando há ${dias} dias.`
    return { ...p, dias, parado: dias >= 2, detalhe: `${p.contato} · ${espera}` }
  })
  const pessoais = await financeiroPessoal(hoje)

  // O que resolver hoje, do mais urgente para o menos.
  const pendencias: Pendencia[] = [
    ...esperando
      .filter((p) => p.parado)
      .map((p) => ({
        tipo: 'Orçamento parado', cor: '#6d3fd9', titulo: p.nome,
        detalhe: p.detalhe, link: `${PAINEL}#/orcamentos/${p.id}`,
        acao: `responder ${p.nome}, que espera há ${p.dias} dias`,
      })),
    ...monitorados
      .filter((t) => comErro(t.id, 'site'))
      .map((t) => ({
        tipo: 'Site fora do ar', cor: '#d92d20', titulo: t.nome,
        detalhe: 'Não respondeu na última conferência.', link: PAINEL,
        acao: `ver o site ${t.nome}, que está fora do ar`,
      })),
    ...monitorados
      .filter((t) => comErro(t.id, 'deploy'))
      .map((t) => ({
        tipo: 'Deploy com erro', cor: '#c4620a', titulo: t.nome,
        detalhe: 'A última publicação não deu certo.', link: PAINEL,
        acao: `conferir o deploy de ${t.nome}`,
      })),
    ...lembretes
      .filter((l) => l.dias <= 0)
      .map((l) => ({
        tipo: 'Lembrete', cor: '#0e7490', titulo: l.titulo,
        detalhe: l.dias < 0
          ? `Era ${quando(l.data, l.dias)}.`
          : l.ate ? `De hoje até ${diaMes(l.ate)}.` : l.horario ? `Hoje às ${l.horario}.` : 'Para hoje.',
        link: `${PAINEL}#/calendario?dia=${l.data}`,
        acao: `lembrar de: ${l.titulo}`,
      })),
    // Conta e acerto entram na véspera, para dar tempo de pagar.
    ...pessoais
      .filter((p) => p.dias <= 1)
      .map((p) => {
        const prazo = p.dias === 1 ? 'amanhã' : p.dias === 0 ? 'hoje' : quando(p.data, p.dias)
        if (p.conta) {
          return {
            tipo: 'Pagar', cor: '#c2410c', titulo: `${p.valor} · ${p.nome}`,
            detalhe: p.dias < 0 ? `Venceu ${prazo}.` : `Vence ${prazo}.`,
            link: `${PAINEL}#/contas`,
            acao: `pagar ${p.valor} de ${p.nome}`,
          }
        }
        return {
          tipo: 'Acertar', cor: '#c2410c', titulo: `${p.valor} · ${p.eu_devo ? `Devo a ${p.nome}` : `${p.nome} me deve`}`,
          detalhe: p.dias < 0 ? `Era para acertar ${prazo}.` : `Para acertar ${prazo}.`,
          link: `${PAINEL}#/contas`,
          acao: p.eu_devo ? `acertar ${p.valor} com ${p.nome}` : `receber ${p.valor} de ${p.nome}`,
        }
      }),
    ...contas
      .filter((c) => c.dias <= 0)
      .map((c) => ({
        tipo: 'Cobrar', cor: '#128c4a', titulo: `${c.valor} · ${c.projeto}`,
        detalhe: c.dias === 0 ? 'Vence hoje.' : `Venceu ${quando(c.data, c.dias)}.`, link: PAINEL,
        acao: `cobrar ${c.valor} de ${c.projeto}`,
      })),
    ...entregas
      .filter((t) => t.dias <= 0)
      .map((t) => ({
        tipo: t.dias === 0 ? 'Para hoje' : 'Atrasado', cor: '#1f4fd8', titulo: t.tarefa,
        detalhe: t.dias === 0 ? t.projeto : `${t.projeto} · o prazo era ${quando(t.data, t.dias)}`,
        link: `${PAINEL}#/calendario`,
        acao: `cuidar do prazo de ${t.projeto}`,
      })),
    ...esperando.filter((p) => !p.parado).map((p) => ({
      tipo: 'Orçamento sem resposta', cor: '#6d3fd9', titulo: p.nome,
      detalhe: p.detalhe, link: `${PAINEL}#/orcamentos/${p.id}`,
      acao: `responder ${p.nome}`,
    })),
  ]

  const proximos = [
    ...lembretes
      .filter((l) => l.dias > 0)
      .map((l) => ({
        data: l.data,
        dias: l.dias,
        texto: l.ate ? `${l.titulo} · até ${diaMes(l.ate)}` : l.horario ? `${l.titulo} · ${l.horario}` : l.titulo,
      })),
    ...entregas.filter((t) => t.dias > 0).map((t) => ({ data: t.data, dias: t.dias, texto: `${t.tarefa} · ${t.projeto}` })),
    ...contas.filter((c) => c.dias > 0).map((c) => ({ data: c.data, dias: c.dias, texto: `Receber ${c.valor} · ${c.projeto}` })),
    ...pessoais
      .filter((p) => p.dias > 1)
      .map((p) => ({ data: p.data, dias: p.dias, texto: `${p.conta ? 'Pagar' : 'Acertar'} ${p.valor} · ${p.nome}` })),
  ]
    .sort((a, b) => a.dias - b.dias)
    .slice(0, 4)
    .map((p) => ({ quando: maiuscula(quando(p.data, p.dias).replace('-feira', '')), texto: p.texto }))

  const total = pendencias.length
  const caidos = sites.filter((s) => !s.noAr).length
  const titulo = total === 0
    ? 'Tudo em dia, Matheus.'
    : total === 1 ? 'Uma coisa para resolver hoje.' : `${total} coisas para resolver hoje.`

  let recado: string
  if (total === 0) {
    recado = 'Bom dia! Nada atrasado e ninguém esperando resposta.'
    if (sites.length) recado += ' Seus sites estão todos no ar.'
    recado += proximos.length ? ' Abaixo está o que vem nos próximos dias.' : ' Dia livre para tocar o que você quiser.'
  } else {
    const [primeira, ...resto] = pendencias.map((p) => p.acao)
    recado = `Bom dia! Comece por aqui: ${primeira}.`
    if (resto.length > 3) recado += ` Depois tem mais ${resto.length} coisas na lista.`
    else if (resto.length) recado += ` Depois é ${juntar(resto)}.`
    if (sites.length && !caidos) recado += ' Os sites estão todos no ar.'
  }

  const pedido = pedidos.data!.find((p) => linkWhatsApp(p.contato, p.nome))
  const whatsapp = pedido
    ? { nome: pedido.nome.split(' ')[0], endereco: linkWhatsApp(pedido.contato, pedido.nome)! }
    : null

  return { titulo, recado, pendencias, proximos, visitas: await visitasDeOntem(hoje), sites, whatsapp }
}

function assuntoDe(r: Resumo) {
  if (r.pendencias.length === 0) return '☀️ Bom dia! Está tudo em dia'
  const urgente = r.pendencias[0].acao
  return `☀️ Hoje: ${urgente}${r.pendencias.length > 1 ? ` (e mais ${r.pendencias.length - 1})` : ''}`
}

// E-mail usa tabelas e estilo em cada elemento: é o que os leitores de e-mail entendem.
function montarHtml(r: Resumo): string {
  const fonte = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"
  const rotulo = `${fonte};font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8a`
  const data = new Date().toLocaleDateString('pt-BR', { timeZone: FUSO, weekday: 'long', day: 'numeric', month: 'long' })
  const secao = (nome: string, conteudo: string) =>
    `<tr><td style="padding:28px 28px 0"><div style="${rotulo};padding:0 0 12px">${nome}</div>${conteudo}</td></tr>`
  const botao = (texto: string, endereco: string, fundo: string) =>
    `<tr><td style="padding:0 0 10px"><a href="${escapar(endereco)}" style="${fonte};display:block;background:${fundo};color:#ffffff;text-decoration:none;text-align:center;font-size:16px;font-weight:600;padding:15px 20px;border-radius:999px">${escapar(texto)}</a></td></tr>`

  const pendencia = (p: Pendencia) =>
    `<a href="${escapar(p.link)}" style="display:block;text-decoration:none;background:#f6f6f6;border-radius:12px;padding:15px 18px;margin:0 0 10px">
      <span style="${fonte};display:block;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${p.cor}">● ${p.tipo}</span>
      <span style="${fonte};display:block;font-size:18px;line-height:1.35;font-weight:600;color:#111111;padding:6px 0 2px;word-break:break-word">${escapar(p.titulo)}</span>
      <span style="${fonte};display:block;font-size:14px;line-height:1.5;color:#6b6b6b;word-break:break-word">${escapar(p.detalhe)}</span>
    </a>`

  const proximos = r.proximos
    .map(
      (p, i) => `<tr>
      <td width="84" valign="top" style="${fonte};font-size:14px;font-weight:700;color:#111111;padding:11px 0;${i ? 'border-top:1px solid #eeeeee' : ''}">${escapar(p.quando)}</td>
      <td valign="top" style="${fonte};font-size:14px;line-height:1.5;color:#444444;padding:11px 0;word-break:break-word;${i ? 'border-top:1px solid #eeeeee' : ''}">${escapar(p.texto)}</td>
    </tr>`,
    )
    .join('')

  const visitas = (v: NonNullable<Resumo['visitas']>) =>
    `<a href="${PAINEL}#/visitas" style="display:block;text-decoration:none;background:#f6f6f6;border-radius:12px;padding:15px 18px">
      <span style="${fonte};display:block;font-size:18px;line-height:1.35;font-weight:600;color:#111111;padding:0 0 2px">${escapar(v.titulo)}</span>
      <span style="${fonte};display:block;font-size:14px;line-height:1.5;color:#6b6b6b;word-break:break-word">${escapar(v.detalhe)}</span>
    </a>`

  const sites = r.sites
    .map(
      (s) =>
        `<span style="${fonte};display:inline-block;border:1px solid ${s.noAr ? '#e6e6e6' : '#f3b4ae'};background:${s.noAr ? '#ffffff' : '#fdf0ee'};border-radius:999px;padding:7px 13px;margin:0 6px 8px 0;font-size:13px;color:#222222"><span style="color:${s.noAr ? '#17a257' : '#d92d20'}">●</span>&nbsp; ${escapar(s.nome)}</span>`,
    )
    .join('')

  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0f0f0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f0">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
  <tr><td style="background:#0a0a0a;padding:32px 28px">
    <div style="${fonte};font-size:13px;color:#a3a3a3;padding:0 0 10px">${escapar(maiuscula(data))}</div>
    <div style="${fonte};font-size:28px;line-height:1.2;font-weight:700;color:#ffffff">${escapar(r.titulo)}</div>
  </td></tr>
  <tr><td style="${fonte};padding:26px 28px 0;font-size:17px;line-height:1.65;color:#222222">${escapar(r.recado)}</td></tr>
  ${r.pendencias.length ? secao('Para resolver', r.pendencias.map(pendencia).join('')) : ''}
  ${r.proximos.length ? secao('Próximos dias', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${proximos}</table>`) : ''}
  ${r.visitas ? secao('Seu portfólio ontem', visitas(r.visitas)) : ''}
  ${r.sites.length ? secao('Seus sites', sites) : ''}
  <tr><td style="padding:28px 28px 18px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${botao('Abrir o painel', PAINEL, '#0a0a0a')}
      ${r.whatsapp ? botao(`Responder ${r.whatsapp.nome} no WhatsApp`, r.whatsapp.endereco, '#128c4a') : ''}
    </table>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

/** Versão sem formatação, para quem não mostra HTML. */
function montarTexto(r: Resumo): string {
  const lista = (nome: string, linhas: string[]) => (linhas.length ? [`${nome}\n${linhas.map((l) => `- ${l}`).join('\n')}`] : [])
  return [
    r.titulo,
    r.recado,
    ...lista('Para resolver', r.pendencias.map((p) => `${p.tipo}: ${p.titulo} (${p.detalhe})`)),
    ...lista('Próximos dias', r.proximos.map((p) => `${p.quando}: ${p.texto}`)),
    ...lista('Seu portfólio ontem', r.visitas ? [`${r.visitas.titulo}. ${r.visitas.detalhe}`] : []),
    ...lista('Seus sites', r.sites.map((s) => `${s.nome}: ${s.noAr ? 'no ar' : 'fora do ar'}`)),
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
