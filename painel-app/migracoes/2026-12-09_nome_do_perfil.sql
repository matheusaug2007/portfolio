-- Perfil no painel: campo do nome.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- O site não tinha um campo para o nome (ele estava fixo no HTML).
-- Só acrescenta uma linha em `site_content`. Pode ser rodado mais de uma vez.

insert into public.site_content (key, label, value, sort)
values ('nome', 'Perfil: nome', 'Matheus Augusto', 0)
on conflict (key) do nothing;
