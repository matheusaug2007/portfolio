// Função do Supabase (Edge Function) que pede ao Google (PageSpeed Insights) a nota de
// cada site monitorado, do jeito que ele aparece no celular.
// Publicar como função "notas-google" no projeto Supabase "portfolio".
//
// Quem pode chamar:
// - o agendamento semanal, com o cabeçalho x-segredo igual ao segredo CONFERIR_SEGREDO:
//   mede todos e responde na hora, sem esperar terminar;
// - o botão "Medir agora" do painel, com a sessão do administrador e o corpo
//   {"trabalho_id": "..."}: mede um e espera o resultado.
//
// Segredo novo: PAGESPEED_CHAVE, uma chave de API do Google com a "PageSpeed Insights API".

import { createClient } from 'jsr:@supabase/supabase-js@2'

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
}

const doAgendamento = (req: Request) => {
  const segredo = Deno.env.get('CONFERIR_SEGREDO')
  return Boolean(segredo) && req.headers.get('x-segredo') === segredo
}

async function doAdministrador(req: Request): Promise<boolean> {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return false
  const cliente = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data, error } = await cliente.rpc('sou_administrador')
  return !error && data === true
}

/** As três coisas que mais derrubam a nota, nas palavras do Google. */
function oQueMelhorar(resultado: any): string[] {
  const ruins = new Map<string, { titulo: string; nota: number; peso: number }>()
  for (const categoria of Object.values<any>(resultado.categories)) {
    for (const ref of categoria.auditRefs) {
      const item = resultado.audits[ref.id]
      // "metrics" são as medidas (tempo disso, tempo daquilo), não algo para consertar.
      if (!item || ref.group === 'metrics' || ref.group === 'hidden') continue
      if (item.score === null || item.score >= 0.9) continue
      if (['informative', 'manual', 'notApplicable'].includes(item.scoreDisplayMode)) continue
      const economia = Object.values<number>(item.metricSavings ?? {}).reduce((soma, v) => soma + v, 0)
      ruins.set(ref.id, { titulo: item.title, nota: item.score, peso: ref.weight * (1 - item.score) + economia / 1000 })
    }
  }
  return [...ruins.values()]
    .sort((a, b) => b.peso - a.peso || a.nota - b.nota)
    .slice(0, 3)
    .map((r) => r.titulo)
}

/** Mede um site e grava. Devolve o motivo quando não consegue. */
async function medir(trabalho: Trabalho, chave: string): Promise<string | null> {
  const link = trabalho.link_site.trim()
  const consulta = new URLSearchParams({
    url: /^https?:\/\//i.test(link) ? link : `https://${link}`,
    strategy: 'mobile',
    locale: 'pt-BR',
    key: chave,
  })
  for (const categoria of ['performance', 'seo', 'accessibility', 'best-practices']) {
    consulta.append('category', categoria)
  }

  try {
    const r = await fetch(`https://pagespeedonline.googleapis.com/pagespeedonline/v5/runPagespeed?${consulta}`, {
      signal: AbortSignal.timeout(110_000),
    })
    if (!r.ok) {
      const corpo = await r.json().catch(() => null)
      return `${trabalho.nome}: o Google respondeu ${r.status} ${corpo?.error?.message ?? ''}`
    }
    const { lighthouseResult } = await r.json()
    const nota = (nome: string) => {
      const valor = lighthouseResult.categories[nome]?.score
      if (typeof valor !== 'number') throw new Error(`sem nota de ${nome}`)
      return Math.round(valor * 100)
    }
    const { error } = await supabase.from('notas_google').insert({
      trabalho_id: trabalho.id,
      velocidade: nota('performance'),
      busca: nota('seo'),
      acessibilidade: nota('accessibility'),
      boas_praticas: nota('best-practices'),
      melhorias: oQueMelhorar(lighthouseResult),
    })
    return error ? `${trabalho.nome}: não deu para gravar: ${error.message}` : null
  } catch (erro) {
    return `${trabalho.nome}: ${erro instanceof Error ? erro.message : 'falhou'}`
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const agendado = doAgendamento(req)
  if (!agendado && !(await doAdministrador(req))) {
    return Response.json({ erro: 'não autorizado' }, { status: 401, headers: cors })
  }

  const chave = Deno.env.get('PAGESPEED_CHAVE')
  if (!chave) return Response.json({ erro: 'sem_chave' }, { status: 503, headers: cors })

  const corpo = await req.json().catch(() => null)
  const um = typeof corpo?.trabalho_id === 'string' ? corpo.trabalho_id : null

  let busca = supabase.from('trabalhos').select('id, nome, link_site').neq('link_site', '')
  busca = um ? busca.eq('id', um) : busca.eq('monitorar', true).eq('status', 'ativo')
  const { data, error } = await busca
  if (error) return Response.json({ erro: error.message }, { status: 500, headers: cors })

  const medirTodos = async () => {
    const erros = (await Promise.all((data as Trabalho[]).map((t) => medir(t, chave)))).filter(Boolean)
    if (erros.length) console.error(erros.join('\n'))
    return erros
  }

  // Cada medição leva perto de um minuto: o agendamento não precisa esperar.
  if (agendado && !um) {
    // @ts-ignore: existe no ambiente do Supabase.
    EdgeRuntime.waitUntil(medirTodos())
    return Response.json({ medindo: data.length }, { status: 202, headers: cors })
  }

  const erros = await medirTodos()
  return Response.json({ medidos: data.length - erros.length, erros }, { status: erros.length ? 502 : 200, headers: cors })
})
