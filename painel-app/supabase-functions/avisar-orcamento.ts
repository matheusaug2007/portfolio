// Função do Supabase (Edge Function) que manda um e-mail quando chega um pedido de
// orçamento pelo site.
// Publicar como função "avisar-orcamento" no projeto Supabase "portfolio".
//
// Quem chama é o banco, assim que o pedido é gravado, mandando só o código do pedido
// (um uuid que não aparece em lugar nenhum). Cada pedido gera no máximo um e-mail,
// então chamar de novo não faz nada. A função não devolve dados do pedido.
//
// Usa os mesmos segredos do aviso de site fora do ar: RESEND_API_KEY e EMAIL_AVISO.
//
// Resposta automática (opcional): quando a pessoa deixa e-mail, ela recebe um "recebi seu pedido".
// Só liga com o segredo EMAIL_REMETENTE (ex.: "Matheus Augusto <contato@matheuscode.dev.br>"),
// que precisa ser de um domínio verificado no Resend. EMAIL_RESPOSTA (opcional) é para onde vão
// as respostas dela. Se essa parte falhar, o aviso para você já foi e nada muda.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const PAINEL = 'https://painel.matheuscode.dev.br/painel/'
const SITE = 'https://www.matheuscode.dev.br/'
// O mesmo número do botão verde do site.
const MEU_WHATSAPP = '5544999071031'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

interface Pedido {
  nome: string
  contato: string
  mensagem: string
  recebidoEm: string
  link: string
}

// Tudo que a pessoa digitou passa por aqui antes de entrar no HTML.
const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Link do WhatsApp quando o contato é um telefone com DDD; senão, null. */
function linkWhatsApp(contato: string, nome: string): string | null {
  if (contato.includes('@')) return null
  const digitos = contato.replace(/\D/g, '')
  if (digitos.length < 10) return null
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos
  const ola = `Olá, ${nome.split(' ')[0]}! Recebi seu pedido de orçamento pelo site.`
  return `https://wa.me/${numero}?text=${encodeURIComponent(ola)}`
}

function responder(p: Pedido): { texto: string; endereco: string; cor: string } | null {
  const whats = linkWhatsApp(p.contato, p.nome)
  if (whats) return { texto: 'Responder no WhatsApp', endereco: whats, cor: '#128c4a' }
  if (p.contato.includes('@')) {
    const assunto = encodeURIComponent('Seu pedido de orçamento')
    return { texto: 'Responder por e-mail', endereco: `mailto:${encodeURIComponent(p.contato).replace('%40', '@')}?subject=${assunto}`, cor: '#1f4fd8' }
  }
  return null
}

// E-mail usa tabelas e estilo em cada elemento: é o que os leitores de e-mail entendem.
function montarHtml(p: Pedido): string {
  const resposta = responder(p)
  const fonte = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"
  const rotulo = `${fonte};font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8a;padding:0 0 4px`
  const botao = (texto: string, endereco: string, fundo: string) =>
    `<tr><td style="padding:0 0 10px"><a href="${escapar(endereco)}" style="${fonte};display:block;background:${fundo};color:#ffffff;text-decoration:none;text-align:center;font-size:16px;font-weight:600;padding:15px 20px;border-radius:999px">${texto}</a></td></tr>`

  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0f0f0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f0">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
  <tr><td style="background:#0a0a0a;padding:28px">
    <div style="${fonte};font-size:13px;color:#a3a3a3;padding:0 0 8px">Novo pedido de orçamento</div>
    <div style="${fonte};font-size:26px;line-height:1.25;font-weight:700;color:#ffffff;word-break:break-word">${escapar(p.nome)}</div>
    <div style="${fonte};font-size:13px;color:#a3a3a3;padding:8px 0 0">${escapar(p.recebidoEm)}</div>
  </td></tr>
  <tr><td style="padding:28px 28px 0">
    <div style="${rotulo}">Contato</div>
    <div style="${fonte};font-size:18px;font-weight:600;color:#111111;word-break:break-word;padding:0 0 22px">${escapar(p.contato)}</div>
    <div style="${rotulo}">O que precisa</div>
    <div style="${fonte};font-size:16px;line-height:1.6;color:#222222;background:#f6f6f6;border-radius:12px;padding:16px 18px;white-space:pre-wrap;word-break:break-word">${escapar(p.mensagem).replace(/\r?\n/g, '<br>')}</div>
  </td></tr>
  <tr><td style="padding:26px 28px 18px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${botao('Abrir no painel', p.link, '#0a0a0a')}
      ${resposta ? botao(resposta.texto, resposta.endereco, resposta.cor) : ''}
    </table>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

// O "recebi seu pedido" que vai para quem pediu. Curto, sem prometer prazo.
function montarHtmlConfirmacao(p: Pedido): string {
  const fonte = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"
  const primeiro = escapar(p.nome.split(' ')[0])
  const zap = `https://wa.me/${MEU_WHATSAPP}?text=${encodeURIComponent(`Olá, Matheus! Sou ${p.nome} e mandei um pedido pelo site.`)}`
  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0f0f0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f0">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
  <tr><td style="padding:32px 28px 0">
    <div style="${fonte};font-size:24px;line-height:1.3;font-weight:700;color:#111111">Oi, ${primeiro}! Recebi seu pedido.</div>
    <div style="${fonte};font-size:16px;line-height:1.6;color:#333333;padding:14px 0 22px">Aqui é o Matheus. Vou ler com calma e te respondo em breve. Esta é a ideia que você me mandou:</div>
    <div style="${fonte};font-size:15px;line-height:1.6;color:#222222;background:#f6f6f6;border-radius:12px;padding:16px 18px;white-space:pre-wrap;word-break:break-word">${escapar(p.mensagem).replace(/\r?\n/g, '<br>')}</div>
  </td></tr>
  <tr><td style="padding:26px 28px 8px">
    <div style="${fonte};font-size:15px;color:#333333;padding:0 0 12px">Se quiser adiantar a conversa:</div>
    <a href="${escapar(zap)}" style="${fonte};display:block;background:#128c4a;color:#ffffff;text-decoration:none;text-align:center;font-size:16px;font-weight:600;padding:15px 20px;border-radius:999px">Me chamar no WhatsApp</a>
  </td></tr>
  <tr><td style="padding:18px 28px 28px">
    <div style="${fonte};font-size:13px;color:#8a8a8a">Matheus Augusto · <a href="${SITE}" style="color:#8a8a8a">matheuscode.dev.br</a></div>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

/** Manda um e-mail pelo Resend. Devolve o motivo quando não consegue. */
async function enviar(chave: string, corpo: Record<string, unknown>): Promise<string | null> {
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: `Bearer ${chave}`,
        'Content-Type': 'application/json',
        'User-Agent': 'PainelMatheus/1.0',
      },
      body: JSON.stringify(corpo),
    })
    return r.ok ? null : `Resend respondeu ${r.status}: ${await r.text()}`
  } catch {
    return 'não deu para falar com o Resend'
  }
}

/** Resposta automática para quem deixou e-mail. Só com EMAIL_REMETENTE; falha não atrapalha nada. */
async function confirmarParaQuemPediu(p: Pedido) {
  const chave = Deno.env.get('RESEND_API_KEY')
  const de = Deno.env.get('EMAIL_REMETENTE')
  const email = p.contato.trim()
  if (!chave || !de || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return
  const respostas = Deno.env.get('EMAIL_RESPOSTA') || Deno.env.get('EMAIL_AVISO')
  const erro = await enviar(chave, {
    from: de,
    to: [email],
    ...(respostas ? { reply_to: respostas } : {}),
    subject: `Recebi seu pedido, ${p.nome.split(' ')[0]}!`,
    html: montarHtmlConfirmacao(p),
    text: `Oi, ${p.nome.split(' ')[0]}! Recebi seu pedido.\n\nAqui é o Matheus. Vou ler com calma e te respondo em breve. Esta é a ideia que você me mandou:\n\n${p.mensagem}\n\nSe quiser adiantar a conversa, me chama no WhatsApp: https://wa.me/${MEU_WHATSAPP}\n\nMatheus Augusto · ${SITE}`,
  })
  if (erro) console.error('resposta automática:', erro)
}

/** Manda o aviso para você. Devolve o motivo quando não consegue. */
async function mandarEmail(p: Pedido): Promise<string | null> {
  const chave = Deno.env.get('RESEND_API_KEY')
  const para = Deno.env.get('EMAIL_AVISO')
  if (!chave || !para) return 'faltam os segredos RESEND_API_KEY e EMAIL_AVISO'
  return await enviar(chave, {
    // Sem domínio próprio no Resend, o remetente é este e só chega no e-mail da conta.
    from: 'Painel <onboarding@resend.dev>',
    to: [para],
    // Se a pessoa deixou e-mail, o botão "Responder" já vai para ela.
    ...(p.contato.includes('@') ? { reply_to: p.contato } : {}),
    subject: `💬 Pedido de orçamento: ${p.nome}`,
    html: montarHtml(p),
    text: `Novo pedido de orçamento (${p.recebidoEm})\n\nNome: ${p.nome}\nContato: ${p.contato}\n\n${p.mensagem}\n\nAbrir no painel: ${p.link}`,
  })
}

const resposta = (dados: unknown, status = 200) => Response.json(dados, { status })

Deno.serve(async (req) => {
  const corpo = await req.json().catch(() => null)
  const id = corpo?.pedido
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return resposta({ erro: 'pedido inválido' }, 400)

  // Marca antes de mandar: duas chamadas ao mesmo tempo não viram dois e-mails.
  const { data: pedido, error } = await supabase
    .from('pedidos_orcamento')
    .update({ avisado_em: new Date().toISOString() })
    .eq('id', id)
    .is('avisado_em', null)
    .select('nome, contato, mensagem, recebido_em')
    .maybeSingle()
  if (error) {
    console.error(error.message)
    return resposta({ enviado: false }, 500)
  }
  if (!pedido) return resposta({ enviado: false })

  const desmarcar = () => supabase.from('pedidos_orcamento').update({ avisado_em: null }).eq('id', id)

  const dados: Pedido = {
    nome: pedido.nome,
    contato: pedido.contato,
    mensagem: pedido.mensagem,
    // O servidor roda em UTC: sem o fuso, a hora sairia 3h adiantada.
    recebidoEm: new Date(pedido.recebido_em).toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      dateStyle: 'long',
      timeStyle: 'short',
    }),
    link: `${PAINEL}#/orcamentos/${id}`,
  }
  const erroEmail = await mandarEmail(dados)
  if (erroEmail) {
    console.error(erroEmail)
    await desmarcar()
    return resposta({ enviado: false }, 502)
  }
  // Só depois do seu aviso, e uma vez por pedido (o avisado_em já está marcado).
  await confirmarParaQuemPediu(dados)
  return resposta({ enviado: true })
})
