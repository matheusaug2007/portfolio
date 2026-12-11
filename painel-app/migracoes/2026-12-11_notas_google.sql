-- Nota do Google (PageSpeed) de cada site monitorado.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Antes: publicar a função "notas-google" e cadastrar o segredo PAGESPEED_CHAVE.
-- Quem grava é a função, com a chave de serviço. O painel só lê.
-- Só cria coisas novas. Pode ser rodado mais de uma vez.

begin;

-- 1) Uma linha por medição, para dar para comparar com a anterior. Notas de 0 a 100.
create table if not exists public.notas_google (
  id             bigint generated always as identity primary key,
  trabalho_id    uuid not null references public.trabalhos (id) on delete cascade,
  medido_em      timestamptz not null default now(),
  velocidade     smallint not null check (velocidade between 0 and 100),
  busca          smallint not null check (busca between 0 and 100),
  acessibilidade smallint not null check (acessibilidade between 0 and 100),
  boas_praticas  smallint not null check (boas_praticas between 0 and 100),
  melhorias      text[] not null default '{}'
);

create index if not exists notas_google_trabalho_idx on public.notas_google (trabalho_id, medido_em desc);

alter table public.notas_google enable row level security;
revoke all on public.notas_google from anon, authenticated;
grant select on public.notas_google to authenticated;

drop policy if exists "notas so administrador le" on public.notas_google;
create policy "notas so administrador le" on public.notas_google
  for select to authenticated
  using ((select private.is_admin()));

-- 2) Mede todos toda segunda-feira às 6h de Brasília (9h UTC).
--    Copia o comando da conferência dos sites, que já tem a chave e o segredo.
select cron.schedule(
  'notas-google',
  '0 9 * * 1',
  replace(command, '/functions/v1/conferir-sites', '/functions/v1/notas-google')
)
  from cron.job
 where jobname = 'conferir-sites-6h';

commit;

-- Conferência: deve mostrar `protegida = true` e `agendado = true`.
select relrowsecurity as protegida,
       exists (select 1 from cron.job where jobname = 'notas-google') as agendado
  from pg_class
 where oid = 'public.notas_google'::regclass;
