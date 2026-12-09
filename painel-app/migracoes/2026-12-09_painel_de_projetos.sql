-- Painel de projetos: tabelas novas.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Só cria coisas novas. Não altera nem apaga nada de `projects`, `skills`,
-- `site_content` ou `secoes`. Pode ser rodado mais de uma vez.
-- Ou entra tudo, ou nada (begin ... commit).

begin;

-- 1) Clientes
create table if not exists public.clientes (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null check (btrim(nome) <> ''),
  contato     text not null default '',
  observacoes text not null default ''
);

-- 2) Trabalhos (os projetos do painel)
create table if not exists public.trabalhos (
  id               uuid primary key default gen_random_uuid(),
  nome             text not null check (btrim(nome) <> ''),
  icone            text not null default '',   -- vazio: o ícone vem do tipo
  tipos            text[] not null default '{}'
                   check (tipos <@ array['cliente', 'profissional', 'pessoal', 'faculdade', 'igreja', 'modelo']),
  status           text not null default 'ativo'
                   check (status in ('ativo', 'pausado', 'finalizado', 'arquivado')),
  cliente_id       uuid references public.clientes (id) on delete set null,
  link_site        text not null default '',
  link_repositorio text not null default '',
  hospedagem       text not null default '',
  proximo_passo    text not null default '',
  prazo            date,
  observacoes      text not null default '',
  posicao          integer not null default 0, -- ordem dos cartões, definida ao arrastar
  atualizado_em    timestamptz not null default now()
);

-- 3) Conversas: somem junto se o trabalho for apagado.
create table if not exists public.conversas (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid references public.clientes (id) on delete set null,
  trabalho_id uuid references public.trabalhos (id) on delete cascade,
  data        date not null default current_date,
  anotacao    text not null check (btrim(anotacao) <> '')
);

-- 4) Cobranças: um trabalho com cobrança não pode ser apagado, para não perder o histórico de dinheiro.
create table if not exists public.cobrancas (
  id          uuid primary key default gen_random_uuid(),
  trabalho_id uuid not null references public.trabalhos (id) on delete restrict,
  descricao   text not null default '',
  valor       numeric(12, 2) not null check (valor > 0),
  vencimento  date,
  pago_em     date
);

create index if not exists trabalhos_cliente_id_idx on public.trabalhos (cliente_id);
create index if not exists conversas_cliente_id_idx on public.conversas (cliente_id);
create index if not exists conversas_trabalho_id_idx on public.conversas (trabalho_id);
create index if not exists cobrancas_trabalho_id_idx on public.cobrancas (trabalho_id);

-- 5) Segurança: só o administrador lê e escreve. Visitante não tem acesso nenhum.
alter table public.clientes  enable row level security;
alter table public.trabalhos enable row level security;
alter table public.conversas enable row level security;
alter table public.cobrancas enable row level security;

drop policy if exists "clientes so administrador" on public.clientes;
create policy "clientes so administrador" on public.clientes
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "trabalhos so administrador" on public.trabalhos;
create policy "trabalhos so administrador" on public.trabalhos
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "conversas so administrador" on public.conversas;
create policy "conversas so administrador" on public.conversas
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "cobrancas so administrador" on public.cobrancas;
create policy "cobrancas so administrador" on public.cobrancas
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- O Supabase libera tudo por padrão em tabela nova. Aqui tira tudo e devolve só o necessário.
revoke all on public.clientes, public.trabalhos, public.conversas, public.cobrancas from anon, authenticated;
grant select, insert, update, delete
  on public.clientes, public.trabalhos, public.conversas, public.cobrancas
  to authenticated;

-- 6) `atualizado_em` muda sozinho. Só reordenar os cartões não conta como atualização.
create or replace function private.marcar_atualizacao()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists trabalhos_atualizado_em on public.trabalhos;
create trigger trabalhos_atualizado_em
  before update on public.trabalhos
  for each row
  when ((to_jsonb(old) - 'posicao') is distinct from (to_jsonb(new) - 'posicao'))
  execute function private.marcar_atualizacao();

-- 7) Grava a ordem dos cartões de uma vez. Vale a mesma regra de segurança da tabela.
create or replace function public.ordenar_trabalhos(ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.trabalhos as t
     set posicao = ordem.posicao
    from unnest(ids) with ordinality as ordem(id, posicao)
   where t.id = ordem.id;
$$;

revoke execute on function public.ordenar_trabalhos(uuid[]) from public, anon;
grant execute on function public.ordenar_trabalhos(uuid[]) to authenticated;

commit;

-- Conferência: deve listar as quatro tabelas, todas com `protegida = true`.
select relname as tabela, relrowsecurity as protegida
  from pg_class
 where oid in ('public.clientes'::regclass, 'public.trabalhos'::regclass,
               'public.conversas'::regclass, 'public.cobrancas'::regclass)
 order by relname;
