-- Calendário: lembrete de vários dias (férias, viagem), do dia `data` até o `ultimo_dia`.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Só acrescenta uma coluna, vazia em todos os lembretes que já existem (continuam de um dia só).
-- O painel já tem acesso à tabela inteira, então não precisa mexer em permissão.
-- Pode ser rodado mais de uma vez.

begin;

alter table public.lembretes add column if not exists ultimo_dia date;

alter table public.lembretes drop constraint if exists lembretes_ultimo_dia_depois;
alter table public.lembretes
  add constraint lembretes_ultimo_dia_depois check (ultimo_dia is null or ultimo_dia > data);

commit;
