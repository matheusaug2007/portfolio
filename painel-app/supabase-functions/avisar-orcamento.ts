// Função do Supabase (Edge Function) que manda um e-mail quando chega um pedido de
// orçamento pelo site.
// Publicar como função "avisar-orcamento" no projeto Supabase "portfolio".
//
// Quem chama é o banco, assim que o pedido é gravado, mandando só o código do pedido
// (um uuid que não aparece em lugar nenhum). Cada pedido gera no máximo um e-mail,
// então chamar de novo não faz nada. A função não devolve dados do pedido.
//
// Usa os mesmos segredos do aviso de site fora do ar: RESEND_API_KEY e EMAIL_AVISO.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const PAINEL = 'https://www.matheuscode.dev.br/painel/'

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

/** Manda o e-mail pelo Resend. Devolve o motivo quando não consegue. */
async function mandarEmail(p: Pedido): Promise<string | null> {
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
      body: JSON.stringify({
        // Sem domínio próprio no Resend, o remetente é este e só chega no e-mail da conta.
        from: 'Painel <onboarding@resend.dev>',
        to: [para],
        // Se a pessoa deixou e-mail, o botão "Responder" já vai para ela.
        ...(p.contato.includes('@') ? { reply_to: p.contato } : {}),
        subject: `💬 Pedido de orçamento: ${p.nome}`,
        html: montarHtml(p),
        text: `Novo pedido de orçamento (${p.recebidoEm})\n\nNome: ${p.nome}\nContato: ${p.contato}\n\n${p.mensagem}\n\nAbrir no painel: ${p.link}`,
      }),
    })
    return r.ok ? null : `Resend respondeu ${r.status}: ${await r.text()}`
  } catch {
    return 'não deu para falar com o Resend'
  }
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
    .select('trabalho_id, recebido_em')
    .maybeSingle()
  if (error) {
    console.error(error.message)
    return resposta({ enviado: false }, 500)
  }
  if (!pedido?.trabalho_id) return resposta({ enviado: false })

  const desmarcar = () => supabase.from('pedidos_orcamento').update({ avisado_em: null }).eq('id', id)

  const { data: trabalho, error: erroTrabalho } = await supabase
    .from('trabalhos')
    .select('clientes(nome, contato), conversas(anotacao)')
    .eq('id', pedido.trabalho_id)
    .maybeSingle()
  const cliente = trabalho?.clientes as unknown as { nome: string; contato: string } | null | undefined
  if (erroTrabalho || !cliente) {
    console.error(erroTrabalho?.message ?? 'pedido sem cliente')
    await desmarcar()
    return resposta({ enviado: false }, 500)
  }

  const anotacao: string = (trabalho!.conversas as { anotacao: string }[])[0]?.anotacao ?? ''
  const erroEmail = await mandarEmail({
    nome: cliente.nome,
    contato: cliente.contato,
    mensagem: anotacao.replace(/^Pedido pelo site: /, ''),
    // O servidor roda em UTC: sem o fuso, a hora sairia 3h adiantada.
    recebidoEm: new Date(pedido.recebido_em).toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      dateStyle: 'long',
      timeStyle: 'short',
    }),
    link: `${PAINEL}#/projeto/${pedido.trabalho_id}`,
  })
  if (erroEmail) {
    console.error(erroEmail)
    await desmarcar()
    return resposta({ enviado: false }, 502)
  }
  return resposta({ enviado: true })
})
