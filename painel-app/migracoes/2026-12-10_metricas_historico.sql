-- Métricas dos sites: histórico das conferências para os gráficos do painel.
-- Rodar uma vez no SQL Editor do Supabase (projeto portfolio).

create table if not exists public.historico_verificacoes (
  id uuid primary key default gen_random_uuid(),
  trabalho_id uuid not null references public.trabalhos (id) on delete cascade,
  tipo text not null check (tipo in ('site', 'deploy', 'erros', 'visitas')),
  estado text not null check (estado in ('ok', 'atencao', 'erro', 'sem_dados')),
  valor numeric,
  detalhe text not null default '',
  verificado_em timestamptz not null default now()
);

create index if not exists historico_verificacoes_trabalho_tipo_data
  on public.historico_verificacoes (trabalho_id, tipo, verificado_em desc);

alter table public.historico_verificacoes enable row level security;

drop policy if exists "administrador le historico" on public.historico_verificacoes;
create policy "administrador le historico"
  on public.historico_verificacoes
  for select
  to authenticated
  using (private.is_admin());

revoke all on public.historico_verificacoes from anon, authenticated;
grant select on public.historico_verificacoes to authenticated;

select 'historico_verificacoes' as tabela,
       (select relrowsecurity from pg_class where oid = 'public.historico_verificacoes'::regclass) as protegida;
