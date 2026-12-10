-- Painel de projetos, etapa 3A: site no ar.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
-- Só cria coisas novas e adiciona uma coluna. Pode ser rodado mais de uma vez.

begin;

-- 1) Quais projetos entram no monitoramento. Começa desligado para todos:
--    ligar só nos principais (portfólio, convite, convite aniversário, gestão wave),
--    pelo formulário do painel ou com o update comentado no fim deste arquivo.
alter table public.trabalhos
  add column if not exists monitorar boolean not null default false;

-- 2) Última verificação de cada tipo por projeto.
--    Uma linha por (trabalho, tipo): a função atualiza a mesma linha.
--    Histórico fica para depois, se fizer falta.
create table if not exists public.verificacoes (
  id            uuid primary key default gen_random_uuid(),
  trabalho_id   uuid not null references public.trabalhos (id) on delete cascade,
  tipo          text not null check (tipo in ('site', 'deploy', 'erros', 'visitas')),
  estado        text not null check (estado in ('ok', 'atencao', 'erro', 'sem_dados')),
  detalhe       text not null default '',
  verificado_em timestamptz not null default now(),
  unique (trabalho_id, tipo)
);

create index if not exists verificacoes_trabalho_id_idx
  on public.verificacoes (trabalho_id);

-- 3) Segurança: o painel só lê. Quem grava é a função no Supabase,
--    com a chave de serviço, que ignora o RLS e nunca vai para o navegador.
alter table public.verificacoes enable row level security;

drop policy if exists "verificacoes so administrador" on public.verificacoes;
create policy "verificacoes so administrador" on public.verificacoes
  for select to authenticated
  using ((select private.is_admin()));

revoke all on public.verificacoes from anon, authenticated;
grant select on public.verificacoes to authenticated;

-- 4) A função "conferir-sites" pergunta isto para saber se quem chamou
--    pelo botão do painel é o administrador.
create or replace function public.sou_administrador()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select private.is_admin();
$$;

revoke execute on function public.sou_administrador() from public, anon;
grant execute on function public.sou_administrador() to authenticated;

commit;

-- Conferência: deve listar a tabela com protegida = true.
select relname as tabela, relrowsecurity as protegida
  from pg_class
 where oid = 'public.verificacoes'::regclass;

-- Opcional, para ligar o monitoramento sem abrir o formulário de cada projeto.
-- Rode separado, depois de conferir os nomes cadastrados:
-- update public.trabalhos set monitorar = true
--  where nome ilike any (array['%portfólio%', '%convite%', '%gestão%']);
-- (%convite% cobre o convite e o convite de aniversário; %gestão% cobre a gestão wave.)
