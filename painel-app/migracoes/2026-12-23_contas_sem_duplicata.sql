-- Minhas contas: o banco passa a recusar duas "contas do mês seguinte" da mesma conta.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio", depois de 2026-12-23_minhas_contas.sql.
--
-- Por que: se a mesma conta for paga no celular e no computador quase ao mesmo tempo,
-- cada aparelho cria a do mês seguinte e ela aparece duas vezes. Com este índice, a segunda
-- é recusada e o painel só busca a lista de novo.
--
-- Não altera nem apaga nenhuma conta. Pode ser rodado mais de uma vez.
-- Se já existir uma conta duplicada (duas com o mesmo veio_de), o índice não é criado e o SQL
-- avisa o erro: apague a repetida no painel e rode de novo.

begin;

create unique index if not exists contas_veio_de_unico
  on public.contas (veio_de)
  where veio_de is not null;

-- O índice comum de veio_de fica repetido com o novo.
drop index if exists public.contas_veio_de_idx;

commit;

-- Conferência: deve devolver uma linha, com o índice único.
select indexname, indexdef
from pg_indexes
where schemaname = 'public' and tablename = 'contas' and indexname = 'contas_veio_de_unico';
