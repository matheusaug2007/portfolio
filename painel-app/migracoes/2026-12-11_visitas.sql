-- Visitas do site, contadas pelo próprio painel.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Não guarda nome, IP nem nada que identifique a pessoa: só um código sorteado no
-- navegador dela, o que ela fez, de onde veio e se usa celular ou computador.
-- Visitante não lê nada. Ele só pode chamar `registrar_visita`, que confere os
-- dados e limita a quantidade. Quem lê é o administrador, pelo painel.
-- Só cria coisas novas. Pode ser rodado mais de uma vez.

begin;

create table if not exists public.visitas (
  id        bigint generated always as identity primary key,
  quando    timestamptz not null default now(),
  visitante uuid not null,
  acao      text not null check (acao in
              ('entrou', 'viu_projetos', 'viu_contato', 'projeto', 'whatsapp', 'orcamento', 'email', 'linkedin', 'github')),
  detalhe   text not null default '' check (char_length(detalhe) <= 80),
  origem    text not null default '' check (char_length(origem) <= 60),
  aparelho  text not null check (aparelho in ('celular', 'computador'))
);

create index if not exists visitas_quando_idx on public.visitas (quando);
create index if not exists visitas_visitante_idx on public.visitas (visitante, quando);

alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;
grant select on public.visitas to authenticated;

drop policy if exists "visitas so administrador le" on public.visitas;
create policy "visitas so administrador le" on public.visitas
  for select to authenticated
  using ((select private.is_admin()));

-- A única porta aberta para o site. Passou do limite, ignora sem avisar.
create or replace function public.registrar_visita(quem uuid, o_que text, qual text, de_onde text, em_que text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- por pessoa: 40 registros por hora
  if (select count(*) from public.visitas v
       where v.visitante = quem and v.quando > now() - interval '1 hour') >= 40 then
    return;
  end if;

  -- no total: 5 mil por dia, para ninguém encher o banco
  if (select count(*) from public.visitas v where v.quando > now() - interval '1 day') >= 5000 then
    return;
  end if;

  insert into public.visitas (visitante, acao, detalhe, origem, aparelho)
  values (quem, o_que, left(coalesce(qual, ''), 80), left(coalesce(de_onde, ''), 60), em_que);
end;
$$;

revoke execute on function public.registrar_visita(uuid, text, text, text, text) from public;
grant execute on function public.registrar_visita(uuid, text, text, text, text) to anon, authenticated;

commit;

-- Conferência: deve mostrar `protegida = true` e `visitante_le_tabela = false`.
select relrowsecurity as protegida,
       has_table_privilege('anon', 'public.visitas', 'select') as visitante_le_tabela
  from pg_class
 where oid = 'public.visitas'::regclass;
