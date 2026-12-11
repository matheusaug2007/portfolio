-- O visitante do site só precisa LER os textos e projetos da vitrine.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Hoje as tabelas da vitrine (site_content, projects, skills, secoes) dão ao visitante
-- também permissão de gravar. O que barra é o RLS (regra por linha), então nada vaza,
-- mas é melhor ter duas travas do que uma. Esta migração tira a permissão de gravar.
-- O painel não muda: ele entra como administrador (authenticated), que não é afetado.
-- Não apaga nenhum dado. Pode ser rodado mais de uma vez.

begin;

revoke insert, update, delete, truncate, references, trigger
  on public.site_content, public.projects, public.skills, public.secoes
  from anon;

commit;

-- Conferência: as quatro linhas devem mostrar `anon_le = true` e as outras colunas `false`.
select c.relname as tabela,
       has_table_privilege('anon', c.oid, 'select') as anon_le,
       has_table_privilege('anon', c.oid, 'insert') as anon_insere,
       has_table_privilege('anon', c.oid, 'update') as anon_altera,
       has_table_privilege('anon', c.oid, 'delete') as anon_apaga
  from pg_class c
 where c.oid in ('public.site_content'::regclass, 'public.projects'::regclass,
                 'public.skills'::regclass, 'public.secoes'::regclass)
 order by 1;
