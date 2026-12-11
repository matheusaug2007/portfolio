-- Orçamentos ganham lugar próprio: o pedido do site não vira mais projeto sozinho.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio", depois de
-- 2026-12-11_email_de_orcamento.sql. Depois, publicar de novo a função "avisar-orcamento".
-- Não apaga nada. Pode ser rodado mais de uma vez.

begin;

-- 1) O pedido passa a guardar o que a pessoa escreveu.
alter table public.pedidos_orcamento
  add column if not exists nome      text not null default '',
  add column if not exists mensagem  text not null default '',
  add column if not exists anotacoes text not null default '',
  add column if not exists situacao  text not null default 'novo'
    check (situacao in ('novo', 'conversando', 'fechado', 'descartado'));

-- 2) Pedidos antigos (que já tinham virado projeto): copia os dados do projeto.
update public.pedidos_orcamento as p
   set nome     = c.nome,
       contato  = c.contato,
       mensagem = coalesce((select regexp_replace(v.anotacao, '^Pedido pelo site: ', '')
                              from public.conversas v
                             where v.trabalho_id = t.id and v.anotacao like 'Pedido pelo site: %'
                             limit 1), ''),
       situacao = 'fechado'
  from public.trabalhos t
  join public.clientes c on c.id = t.cliente_id
 where p.trabalho_id = t.id and p.nome = '';

-- 3) Só o administrador vê, muda e apaga. Visitante continua sem acesso.
drop policy if exists "pedidos so administrador" on public.pedidos_orcamento;
create policy "pedidos so administrador" on public.pedidos_orcamento
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

grant select, update, delete on public.pedidos_orcamento to authenticated;

-- 4) O formulário do site agora grava só o pedido.
create or replace function public.pedir_orcamento(seu_nome text, seu_contato text, seu_pedido text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome    text := btrim(regexp_replace(coalesce(seu_nome, ''), '\s+', ' ', 'g'));
  v_contato text := btrim(coalesce(seu_contato, ''));
  v_pedido  text := btrim(coalesce(seu_pedido, ''));
begin
  if char_length(v_nome) not between 2 and 80
     or char_length(v_contato) > 120
     or char_length(v_pedido) not between 5 and 2000
     -- contato precisa parecer um e-mail ou um telefone
     or not (v_contato ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
             or (v_contato ~ '^[0-9()+ .-]+$'
                 and char_length(regexp_replace(v_contato, '[^0-9]', '', 'g')) between 8 and 15))
  then
    raise exception 'pedido_invalido';
  end if;

  -- um pedido por vez, para os limites abaixo não serem furados por envios simultâneos
  perform pg_advisory_xact_lock(hashtext('pedir_orcamento'));

  if exists (select 1 from public.pedidos_orcamento p
              where lower(p.contato) = lower(v_contato) and p.recebido_em > now() - interval '10 minutes') then
    raise exception 'pedido_repetido';
  end if;

  if (select count(*) from public.pedidos_orcamento p
       where p.recebido_em > now() - interval '1 day') >= 20 then
    raise exception 'pedidos_demais';
  end if;

  insert into public.pedidos_orcamento (nome, contato, mensagem)
  values (v_nome, v_contato, v_pedido);
end;
$$;

commit;

-- Conferência: deve mostrar `visitante_le = false` e `admin_le = true`.
select has_table_privilege('anon', 'public.pedidos_orcamento', 'select')          as visitante_le,
       has_table_privilege('authenticated', 'public.pedidos_orcamento', 'select') as admin_le;
