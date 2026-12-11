// Função do Supabase (Edge Function) da métricas: site no ar, histórico, último deploy
// e aviso por e-mail quando um site cai ou volta.
// Publicar como função "conferir-sites" no projeto Supabase "portfolio".
//
// Quem pode chamar:
// - o agendamento (cron), com o cabeçalho x-segredo igual ao segredo
//   CONFERIR_SEGREDO guardado na função;
// - o botão "Conferir agora" do painel, com a sessão do administrador.
//
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem no ambiente da função.
// A chave de serviço nunca vai para o navegador nem para o repositório.
//
// E-mail: segredos RESEND_API_KEY e EMAIL_AVISO. Para testar o envio, chamar com
// o corpo {"testar_email": true}.

import { createClient } from 'jsr:@supabase/supabase-js@2'

// O botão do painel chama de outro endereço (preview/produção), então a
// função precisa responder ao preflight do navegador.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-segredo',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

interface Trabalho {
  id: string
  nome: string
  link_site: string
  hospedagem: string
}

interface Resultado {
  trabalho_id: string
  tipo: string
  estado: string
  detalhe: string
  verificado_em: string
  valor?: number | null
}

async function autorizado(req: Request): Promise<boolean> {
  const segredo = Deno.env.get('CONFERIR_SEGREDO')
  if (segredo && req.headers.get('x-segredo') === segredo) return true

  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return false
  const { data } = await supabase.auth.getUser(token)
  if (!data.user) return false
  // Só o administrador: a mesma regra do RLS, conferida pela leitura de trabalhos.
  const cliente = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: ehAdmin, error } = await cliente.rpc('sou_administrador')
  return !error && ehAdmin === true
}

async function conferir(trabalho: Trabalho): Promise<Resultado> {
  const inicio = Date.now()
  let estado = 'ok'
  let detalhe = ''
  // Se o link foi salvo sem https://, o fetch falha à toa. Completa antes.
  const endereco = /^https?:\/\//i.test(trabalho.link_site.trim())
    ? trabalho.link_site.trim()
    : `https://${trabalho.link_site.trim()}`
  try {
    const resposta = await fetch(endereco, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000),
      headers: { 'User-Agent': 'PainelMatheus/1.0 (conferencia de site no ar)' },
    })
    // Não precisa do corpo, só do código.
    await resposta.body?.cancel()
    detalhe = `HTTP ${resposta.status} em ${Date.now() - inicio}ms`
    // 404 é página que não existe: para quem visita, o site está fora do ar.
    if (resposta.status >= 500 || resposta.status === 404) estado = 'erro'
    else if (resposta.status >= 400) estado = 'atencao'
  } catch (erro) {
    estado = 'erro'
    detalhe = erro instanceof Error && erro.name === 'TimeoutError' ? 'Sem resposta em 10s' : 'Não respondeu'
  }
  return {
    trabalho_id: trabalho.id,
    tipo: 'site',
    estado,
    detalhe,
    valor: estado === 'erro' && detalhe.startsWith('Sem') ? null : Date.now() - inicio,
    verificado_em: new Date().toISOString(),
  }
}

/** Confere de novo antes de dar o site como caído, para uma falha rápida não virar alarme. */
async function conferirComCerteza(trabalho: Trabalho): Promise<Resultado> {
  const primeira = await conferir(trabalho)
  if (primeira.estado !== 'erro') return primeira
  await new Promise((pronto) => setTimeout(pronto, 5_000))
  return conferir(trabalho)
}

/** Manda o e-mail pelo Resend. Devolve o motivo quando não consegue. */
async function mandarEmail(assunto: string, texto: string): Promise<string | null> {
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
      body: JSON.stringify({ from: 'Painel <onboarding@resend.dev>', to: [para], subject: assunto, text: texto }),
    })
    return r.ok ? null : `Resend respondeu ${r.status}: ${await r.text()}`
  } catch {
    return 'não deu para falar com o Resend'
  }
}

/** Anota quem já teve a queda avisada por e-mail. */
async function anotarAviso(sites: Resultado[], avisadoFora: boolean): Promise<string | null> {
  if (sites.length === 0) return null
  const { error } = await supabase
    .from('verificacoes')
    .update({ avisado_fora: avisadoFora })
    .eq('tipo', 'site')
    .in('trabalho_id', sites.map((r) => r.trabalho_id))
  return error ? `não deu para anotar o aviso: ${error.message}` : null
}

/**
 * Um e-mail só, com quem caiu e ainda não foi avisado, e quem tinha sido avisado e
 * voltou a responder normalmente. Um site que passa de "fora" para "atenção" não voltou.
 */
async function avisarMudancas(
  lista: Trabalho[],
  resultados: Resultado[],
  avisados: Set<string>,
): Promise<string | null> {
  const sites = resultados.filter((r) => r.tipo === 'site')
  const caidos = sites.filter((r) => r.estado === 'erro' && !avisados.has(r.trabalho_id))
  const voltaram = sites.filter((r) => r.estado === 'ok' && avisados.has(r.trabalho_id))
  if (caidos.length === 0 && voltaram.length === 0) return null

  const projeto = (r: Resultado) => lista.find((t) => t.id === r.trabalho_id)!
  const nomes = (rs: Resultado[]) => rs.map((r) => projeto(r).nome).join(', ')
  const assunto = [
    caidos.length > 0 ? `🔴 Fora do ar: ${nomes(caidos)}` : '',
    voltaram.length > 0 ? `🟢 Voltou: ${nomes(voltaram)}` : '',
  ].filter(Boolean).join(' · ')
  const texto = [
    ...caidos.map((r) => `${projeto(r).nome} está fora do ar (${r.detalhe}).\n${projeto(r).link_site}`),
    ...voltaram.map((r) => `${projeto(r).nome} voltou ao ar.\n${projeto(r).link_site}`),
    `Conferido em ${dataCurta(new Date().toISOString())}.`,
  ].join('\n\n')
  const erro = await mandarEmail(assunto, texto)
  // Só anota depois que o e-mail saiu: se falhar, a próxima conferência tenta de novo.
  if (erro) return erro
  return (await anotarAviso(caidos, true)) ?? (await anotarAviso(voltaram, false))
}

function semDeploy(trabalho: Trabalho, detalhe: string): Resultado {
  return {
    trabalho_id: trabalho.id,
    tipo: 'deploy',
    estado: 'sem_dados',
    detalhe,
    valor: null,
    verificado_em: new Date().toISOString(),
  }
}

// O servidor roda em UTC: sem o fuso, a hora sairia 3h adiantada.
function dataCurta(iso: string): string {
  return new Date(iso)
    .toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace(',', '')
}

async function deployVercel(trabalho: Trabalho): Promise<Resultado> {
  const token = Deno.env.get('VERCEL_TOKEN')
  if (!token) return semDeploy(trabalho, 'Deploy: sem token da Vercel')
  const cab = { Authorization: `Bearer ${token}` }
  // Casa o projeto pelo domínio do link_site, com ou sem "www". Sem casar, não chuta:
  // mostrar o deploy de outro projeto é pior que não mostrar nenhum.
  const semWww = (endereco: string) =>
    endereco.trim().replace(/^https?:\/\//i, '').replace(/[/?#].*$/, '').replace(/^www\./i, '').toLowerCase()
  const dominio = semWww(trabalho.link_site)
  const busca = await fetch('https://api.vercel.com/v9/projects?limit=100', { headers: cab })
  if (!busca.ok) return semDeploy(trabalho, `Deploy: Vercel respondeu ${busca.status}`)
  const { projects = [] } = await busca.json()
  const projeto = projects.find((p: any) =>
    (p.targets?.production?.alias ?? []).some((a: string) => semWww(a) === dominio) ||
    (p.name === 'portfolio-n2pg' && dominio.includes('matheuscode')),
  )
  if (!projeto) return semDeploy(trabalho, 'Deploy: projeto não achado na Vercel')
  const r = await fetch(
    `https://api.vercel.com/v6/deployments?projectId=${projeto.id}&limit=1&target=production`,
    { headers: cab },
  )
  if (!r.ok) return semDeploy(trabalho, `Deploy: Vercel respondeu ${r.status}`)
  const { deployments = [] } = await r.json()
  const d = deployments[0]
  if (!d) return semDeploy(trabalho, 'Deploy: nenhum deploy de produção')
  const estado = d.state === 'READY' ? 'ok' : d.state === 'ERROR' || d.state === 'CANCELED' ? 'erro' : 'atencao'
  const commit = d.meta?.githubCommitSha ? ` · ${String(d.meta.githubCommitSha).slice(0, 7)}` : ''
  return {
    trabalho_id: trabalho.id, tipo: 'deploy', estado, valor: null,
    detalhe: `Deploy ${estado === 'ok' ? 'pronto' : d.state.toLowerCase()} em ${dataCurta(new Date(d.created).toISOString())}${commit}`,
    verificado_em: new Date().toISOString(),
  }
}

async function deployNetlify(trabalho: Trabalho, sites: any[] | null): Promise<Resultado> {
  const token = Deno.env.get('NETLIFY_TOKEN')
  if (!token) return semDeploy(trabalho, 'Deploy: sem token da Netlify')
  if (!sites) return semDeploy(trabalho, 'Deploy: não deu para listar os sites da Netlify')
  const dominio = trabalho.link_site.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  const site = sites.find((s: any) =>
    [s.url, s.ssl_url, s.custom_domain].some((u: string) => u && u.replace(/^https?:\/\//, '').replace(/\/.*$/, '') === dominio),
  )
  if (!site) return semDeploy(trabalho, 'Deploy: site não achado na Netlify')
  const r = await fetch(`https://api.netlify.com/api/v1/sites/${site.id}/deploys?production=true&per_page=1`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!r.ok) return semDeploy(trabalho, `Deploy: Netlify respondeu ${r.status}`)
  const deploys = await r.json()
  const d = deploys[0]
  if (!d) return semDeploy(trabalho, 'Deploy: nenhum deploy de produção')
  const estado = d.state === 'ready' ? 'ok' : d.state === 'error' ? 'erro' : 'atencao'
  const commit = d.commit_ref ? ` · ${String(d.commit_ref).slice(0, 7)}` : ''
  return {
    trabalho_id: trabalho.id, tipo: 'deploy', estado, valor: null,
    detalhe: `Deploy ${estado === 'ok' ? 'pronto' : d.state} em ${dataCurta(d.created_at)}${commit}`,
    verificado_em: new Date().toISOString(),
  }
}

async function conferirDeploy(trabalho: Trabalho, sitesNetlify: any[] | null): Promise<Resultado> {
  try {
    if (/vercel/i.test(trabalho.hospedagem)) return await deployVercel(trabalho)
    if (/netlify/i.test(trabalho.hospedagem)) return await deployNetlify(trabalho, sitesNetlify)
    return semDeploy(trabalho, 'Deploy: hospedagem sem consulta automática')
  } catch {
    return semDeploy(trabalho, 'Deploy: não deu para consultar agora')
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  if (!(await autorizado(req))) {
    return Response.json({ erro: 'não autorizado' }, { status: 401, headers: cors })
  }

  // O botão do painel chama sem corpo.
  const pedido = await req.json().catch(() => null)
  if (pedido?.testar_email === true) {
    const erro = await mandarEmail(
      'Teste do painel: os avisos estão funcionando',
      'Se você recebeu este e-mail, o painel vai avisar quando um site cair e quando voltar.',
    )
    return Response.json({ enviado: !erro, erro }, { status: erro ? 502 : 200, headers: cors })
  }

  const { data: trabalhos, error } = await supabase
    .from('trabalhos')
    .select('id, nome, link_site, hospedagem')
    .eq('monitorar', true)
    .eq('status', 'ativo')
    .neq('link_site', '')

  if (error) return Response.json({ erro: error.message }, { status: 500, headers: cors })

  const lista = trabalhos as Trabalho[]
  let sitesNetlify: any[] | null = null
  const tokenNetlify = Deno.env.get('NETLIFY_TOKEN')
  if (tokenNetlify && lista.some((t) => /netlify/i.test(t.hospedagem))) {
    try {
      const r = await fetch('https://api.netlify.com/api/v1/sites?per_page=100', {
        headers: { Authorization: `Bearer ${tokenNetlify}` },
      })
      if (r.ok) sitesNetlify = await r.json()
    } catch { /* segue sem deploy da Netlify nesta rodada */ }
  }
  const resultados = [
    ...(await Promise.all(lista.map(conferirComCerteza))),
    ...(await Promise.all(lista.map((t) => conferirDeploy(t, sitesNetlify)))),
  ]

  let erroEmail: string | null = null
  if (resultados.length > 0) {
    // Quais quedas já foram avisadas, para não repetir o e-mail.
    const { data: anteriores, error: erroAnteriores } = await supabase
      .from('verificacoes')
      .select('trabalho_id, avisado_fora')
      .eq('tipo', 'site')

    const { error: erroGravar } = await supabase
      .from('verificacoes')
      .upsert(resultados.map(({ valor: _valor, ...resto }) => resto), { onConflict: 'trabalho_id,tipo' })
    if (erroGravar) return Response.json({ erro: erroGravar.message }, { status: 500, headers: cors })
    // Histórico para os gráficos (só site, com o tempo de resposta em ms).
    const historico = resultados
      .filter((r) => r.tipo === 'site')
      .map(({ trabalho_id, tipo, estado, detalhe, valor, verificado_em }) =>
        ({ trabalho_id, tipo, estado, detalhe, valor: valor ?? null, verificado_em }))
    if (historico.length > 0) {
      await supabase.from('historico_verificacoes').insert(historico)
      const corte = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      await supabase.from('historico_verificacoes').delete().lt('verificado_em', corte)
    }

    if (erroAnteriores) {
      // Acontece se o SQL da coluna avisado_fora ainda não foi rodado.
      erroEmail = `não deu para ler os avisos anteriores: ${erroAnteriores.message}`
    } else {
      const avisados = new Set<string>(anteriores.filter((v) => v.avisado_fora).map((v) => v.trabalho_id))
      erroEmail = await avisarMudancas(lista, resultados, avisados)
    }
    if (erroEmail) console.error(erroEmail)
  }

  return Response.json({ conferidos: resultados.length, resultados, erroEmail }, { headers: cors })
})
