-- Tipos dos lembretes (Reunião, Ligação...), cada um com a sua cor, editáveis no painel.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio", depois de 2026-12-14_lembretes.sql.
--
-- Só cria coisas novas. Não altera nem apaga nenhum lembrete. Pode ser rodado mais de uma vez.
-- Só o administrador lê e escreve; visitante não tem acesso nenhum.

begin;

create table if not exists public.tipos_lembrete (
  id      uuid primary key default gen_random_uuid(),
  nome    text not null check (btrim(nome) <> ''),
  cor     text not null check (cor ~ '^#[0-9a-f]{6}$'),
  -- preenchida só nos dois tipos que vêm dos projetos; o painel não deixa apagar esses
  chave   text unique check (chave in ('prazo', 'cobranca')),
  posicao integer not null default 0
);

alter table public.tipos_lembrete enable row level security;

drop policy if exists "tipos de lembrete so administrador" on public.tipos_lembrete;
create policy "tipos de lembrete so administrador" on public.tipos_lembrete
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on public.tipos_lembrete from anon, authenticated;
grant select, insert, update, delete on public.tipos_lembrete to authenticated;

-- Os tipos iniciais, só se a tabela estiver vazia.
insert into public.tipos_lembrete (nome, cor, chave, posicao)
select *
  from (values
    ('Reunião',  '#7aa2f7', null,       1),
    ('Ligação',  '#5fc4c9', null,       2),
    ('Tarefa',   '#b89ce0', null,       3),
    ('Pessoal',  '#e891b8', null,       4),
    ('Prazo',    '#e6b566', 'prazo',    5),
    ('Cobrança', '#83b592', 'cobranca', 6)
  ) as iniciais (nome, cor, chave, posicao)
 where not exists (select 1 from public.tipos_lembrete);

alter table public.lembretes
  add column if not exists tipo_id uuid references public.tipos_lembrete (id) on delete set null;

create index if not exists lembretes_tipo_id_idx on public.lembretes (tipo_id);

commit;

-- Conferência: deve mostrar 6 tipos, `protegida = true` e `visitante_le_tabela = false`.
select (select count(*) from public.tipos_lembrete) as tipos,
       relrowsecurity as protegida,
       has_table_privilege('anon', 'public.tipos_lembrete', 'select') as visitante_le_tabela
  from pg_class
 where oid = 'public.tipos_lembrete'::regclass;
