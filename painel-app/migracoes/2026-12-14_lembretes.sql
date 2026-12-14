-- Lembretes e anotações do calendário.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Só cria coisas novas. Não altera nem apaga nada. Pode ser rodado mais de uma vez.
-- Só o administrador lê e escreve; visitante não tem acesso nenhum.

begin;

create table if not exists public.lembretes (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null check (btrim(titulo) <> ''),
  data        date not null,
  horario     time,                       -- vazio: vale para o dia inteiro
  anotacao    text not null default '',
  trabalho_id uuid references public.trabalhos (id) on delete set null,
  feito       boolean not null default false,
  criado_em   timestamptz not null default now()
);

create index if not exists lembretes_data_idx on public.lembretes (data);
create index if not exists lembretes_trabalho_id_idx on public.lembretes (trabalho_id);

alter table public.lembretes enable row level security;

drop policy if exists "lembretes so administrador" on public.lembretes;
create policy "lembretes so administrador" on public.lembretes
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on public.lembretes from anon, authenticated;
grant select, insert, update, delete on public.lembretes to authenticated;

commit;

-- Conferência: deve mostrar `protegida = true` e `visitante_le_tabela = false`.
select relrowsecurity as protegida,
       has_table_privilege('anon', 'public.lembretes', 'select') as visitante_le_tabela
  from pg_class
 where oid = 'public.lembretes'::regclass;
