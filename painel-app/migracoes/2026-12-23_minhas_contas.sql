-- Minhas contas: o financeiro pessoal (contas a pagar e acertos com pessoas).
-- Rodar no Supabase (SQL Editor) do projeto "portfolio", depois de 2026-12-14_tipos_de_lembrete.sql.
--
-- Só cria coisas novas. Não altera nem apaga nenhuma conta, lembrete ou cobrança.
-- Pode ser rodado mais de uma vez.
-- Só o administrador lê e escreve; visitante não tem acesso nenhum.

begin;

-- Contas a pagar. Paga: paga_em preenchida. Uma conta que repete gera a do mês seguinte
-- ao ser paga, e a nova guarda em veio_de de qual ela nasceu.
create table if not exists public.contas (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null check (btrim(nome) <> ''),
  valor           numeric(12,2) not null check (valor > 0),
  vencimento      date not null,
  repete_todo_mes boolean not null default false,
  anotacao        text not null default '',
  paga_em         date,
  veio_de         uuid references public.contas (id) on delete set null,
  -- o dia do mês em que vence; a do dia 31 volta para o 31 depois de fevereiro
  dia_do_vencimento smallint check (dia_do_vencimento between 1 and 31),
  criado_em       timestamptz not null default now()
);

create index if not exists contas_vencimento_idx on public.contas (vencimento);
create index if not exists contas_paga_em_idx on public.contas (paga_em);
create index if not exists contas_veio_de_idx on public.contas (veio_de);

-- Acertos com pessoas. eu_devo: true = eu devo à pessoa; false = a pessoa me deve.
create table if not exists public.acertos (
  id          uuid primary key default gen_random_uuid(),
  pessoa      text not null check (btrim(pessoa) <> ''),
  valor       numeric(12,2) not null check (valor > 0),
  eu_devo     boolean not null,
  data        date,                       -- vazio: sem data para acertar
  anotacao    text not null default '',
  acertado_em date,
  criado_em   timestamptz not null default now()
);

create index if not exists acertos_data_idx on public.acertos (data);

alter table public.contas enable row level security;
alter table public.acertos enable row level security;

drop policy if exists "contas so administrador" on public.contas;
create policy "contas so administrador" on public.contas
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "acertos so administrador" on public.acertos;
create policy "acertos so administrador" on public.acertos
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on public.contas from anon, authenticated;
revoke all on public.acertos from anon, authenticated;
grant select, insert, update, delete on public.contas to authenticated;
grant select, insert, update, delete on public.acertos to authenticated;

-- O tipo "Conta pessoal" do calendário, com cor editável e sem poder ser apagado.
alter table public.tipos_lembrete drop constraint if exists tipos_lembrete_chave_check;
alter table public.tipos_lembrete
  add constraint tipos_lembrete_chave_check check (chave in ('prazo', 'cobranca', 'conta'));

-- Entra no fim da lista. Se o tipo já existe, o "having" descarta a linha e nada é inserido.
insert into public.tipos_lembrete (nome, cor, chave, posicao)
select 'Conta pessoal', '#eb9a6b', 'conta', coalesce(max(posicao), 0) + 1
  from public.tipos_lembrete
having not exists (select 1 from public.tipos_lembrete where chave = 'conta');

commit;

-- Conferência: duas linhas com `protegida = true` e `visitante_le_tabela = false`,
-- e `tipo_conta = 1`.
select relname as tabela,
       relrowsecurity as protegida,
       has_table_privilege('anon', oid, 'select') as visitante_le_tabela,
       (select count(*) from public.tipos_lembrete where chave = 'conta') as tipo_conta
  from pg_class
 where oid in ('public.contas'::regclass, 'public.acertos'::regclass);
