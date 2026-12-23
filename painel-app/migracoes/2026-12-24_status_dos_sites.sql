-- Selo "no ar" do portfólio: o site pergunta ao banco como estão os sites que ele mostra.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Só cria uma função nova. Não altera nenhuma tabela nem dado. Pode ser rodado mais de uma vez.
--
-- Segurança: o visitante continua sem acesso a qualquer tabela. Ele só chama esta função, e só recebe
-- resposta para os endereços que ele mesmo perguntar (no máximo 20) e que estejam no painel com o
-- monitoramento ligado. Não dá para listar os sites que você monitora. O que volta é só: o endereço,
-- se está no ar agora e a porcentagem das conferências dos últimos 30 dias.

begin;

create or replace function public.status_dos_sites(enderecos text[])
returns table (endereco text, no_ar boolean, porcentagem numeric, dias integer, medicoes integer)
language sql
stable
security definer
set search_path = ''
as $$
  with pedidos as (
    -- "https://www.exemplo.com/algo?x=1" vira "exemplo.com"
    select distinct regexp_replace(regexp_replace(lower(btrim(e)), '^(https?://)?(www\.)?', ''), '[/?#].*$', '') as host
      from unnest((enderecos)[1:20]) as e
  ),
  alvo as (
    select t.id,
           regexp_replace(regexp_replace(lower(btrim(t.link_site)), '^(https?://)?(www\.)?', ''), '[/?#].*$', '') as host
      from public.trabalhos t
     where t.monitorar and t.status = 'ativo' and btrim(t.link_site) <> ''
  ),
  conferencias as (
    select a.host,
           count(*) as medicoes,
           count(*) filter (where h.estado <> 'erro') as certas,
           min(h.verificado_em) as desde
      from alvo a
      join pedidos p on p.host = a.host
      join public.historico_verificacoes h on h.trabalho_id = a.id
     where h.tipo = 'site' and h.estado <> 'sem_dados' and h.verificado_em > now() - interval '30 days'
     group by a.host
  )
  select c.host,
         coalesce((select v.estado <> 'erro'
                     from public.verificacoes v
                     join alvo a on a.id = v.trabalho_id
                    where a.host = c.host and v.tipo = 'site'
                    limit 1), false),
         -- para baixo: 99,96% aparece como 99,9%, nunca arredondado para 100
         (floor(1000.0 * c.certas / c.medicoes) / 10)::numeric(4, 1),
         least(30, greatest(1, ceil(extract(epoch from now() - c.desde) / 86400)))::integer,
         c.medicoes::integer
    from conferencias c
   -- com menos de 2 dias de conferências, a porcentagem ainda não quer dizer nada
   where c.medicoes >= 96;
$$;

revoke execute on function public.status_dos_sites(text[]) from public;
grant execute on function public.status_dos_sites(text[]) to anon, authenticated;

commit;

-- Conferência: deve devolver uma linha por site monitorado perguntado. O endereço do portfólio é
-- "matheuscode.dev.br"; o visitante também recebe "convite-demo.netlify.app".
select * from public.status_dos_sites(array['https://www.matheuscode.dev.br', 'convite-demo.netlify.app', 'nao-existe.exemplo.com']);
