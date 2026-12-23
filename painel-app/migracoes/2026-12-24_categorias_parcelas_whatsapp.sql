-- Minhas contas: categorias, parcelas e o telefone para cobrar pelo WhatsApp.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio", depois de 2026-12-23_contas_sem_duplicata.sql.
--
-- Só cria e acrescenta. Não altera nem apaga nenhuma conta ou acerto que já existe:
-- as contas antigas ficam sem categoria e sem parcelas, e os acertos antigos sem telefone.
-- Pode ser rodado mais de uma vez.
-- Só o administrador lê e escreve nas categorias; visitante não tem acesso nenhum.

begin;

-- Categorias das contas (moradia, cartão...). O Matheus cria, renomeia, troca a cor e apaga pelo painel.
create table if not exists public.categorias (
  id       uuid primary key default gen_random_uuid(),
  nome     text not null check (btrim(nome) <> ''),
  cor      text not null check (cor ~ '^#[0-9a-f]{6}$'),
  posicao  integer not null default 0,
  criado_em timestamptz not null default now()
);

alter table public.categorias enable row level security;

drop policy if exists "categorias so administrador" on public.categorias;
create policy "categorias so administrador" on public.categorias
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on public.categorias from anon, authenticated;
grant select, insert, update, delete on public.categorias to authenticated;

-- As categorias iniciais, só se a tabela estiver vazia. Dá para mudar tudo pelo painel.
insert into public.categorias (nome, cor, posicao)
select *
  from (values
    ('Moradia',     '#7aa2f7', 1),
    ('Cartão',      '#e891b8', 2),
    ('Assinaturas', '#b89ce0', 3),
    ('Transporte',  '#e6b566', 4),
    ('Saúde',       '#83b592', 5)
  ) as iniciais (nome, cor, posicao)
 where not exists (select 1 from public.categorias);

-- A categoria da conta. Apagar a categoria não apaga as contas: elas ficam sem categoria.
alter table public.contas
  add column if not exists categoria_id uuid references public.categorias (id) on delete set null;

create index if not exists contas_categoria_id_idx on public.contas (categoria_id);

-- Parcelas: "parcela" é o número desta (3) e "parcelas" o total (12). As duas vazias: sem parcelas.
alter table public.contas
  add column if not exists parcela  smallint,
  add column if not exists parcelas smallint;

alter table public.contas drop constraint if exists contas_parcelas_total_check;
alter table public.contas add constraint contas_parcelas_total_check
  check (parcelas is null or parcelas between 2 and 99);

alter table public.contas drop constraint if exists contas_parcelas_juntas_check;
alter table public.contas add constraint contas_parcelas_juntas_check
  check ((parcela is null) = (parcelas is null));

alter table public.contas drop constraint if exists contas_parcela_atual_check;
alter table public.contas add constraint contas_parcela_atual_check
  check (parcela is null or parcela between 1 and parcelas);

-- WhatsApp de quem me deve, para cobrar pelo painel.
alter table public.acertos
  add column if not exists telefone text not null default '';

commit;

-- Conferência: deve mostrar 5 categorias (ou as que você já tinha), `protegida = true`,
-- `visitante_le_tabela = false` e `colunas_novas = 4`.
select (select count(*) from public.categorias) as categorias,
       c.relrowsecurity as protegida,
       has_table_privilege('anon', 'public.categorias', 'select') as visitante_le_tabela,
       (select count(*) from information_schema.columns
         where table_schema = 'public'
           and ((table_name = 'contas' and column_name in ('categoria_id', 'parcela', 'parcelas'))
             or (table_name = 'acertos' and column_name = 'telefone'))) as colunas_novas
  from pg_class c
 where c.oid = 'public.categorias'::regclass;
