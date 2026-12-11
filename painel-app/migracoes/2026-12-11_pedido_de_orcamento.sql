-- Formulário de orçamento do site: o pedido vira um projeto no painel.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Visitante continua sem acesso a nenhuma tabela. Ele só pode chamar a função
-- `pedir_orcamento`, que confere os dados, limita a quantidade e grava o cliente,
-- o projeto e a mensagem. A função não devolve nada.
-- Só cria coisas novas. Pode ser rodado mais de uma vez.

begin;

-- 1) Registro dos pedidos, usado para limitar spam. Ninguém lê nem escreve direto.
create table if not exists public.pedidos_orcamento (
  id          uuid primary key default gen_random_uuid(),
  contato     text not null,
  trabalho_id uuid references public.trabalhos (id) on delete set null,
  recebido_em timestamptz not null default now()
);

create index if not exists pedidos_orcamento_recebido_em_idx on public.pedidos_orcamento (recebido_em);
create index if not exists pedidos_orcamento_trabalho_id_idx on public.pedidos_orcamento (trabalho_id);

alter table public.pedidos_orcamento enable row level security;
revoke all on public.pedidos_orcamento from anon, authenticated;

-- 2) A única porta aberta para o site.
create or replace function public.pedir_orcamento(seu_nome text, seu_contato text, seu_pedido text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome     text := btrim(regexp_replace(coalesce(seu_nome, ''), '\s+', ' ', 'g'));
  v_contato  text := btrim(coalesce(seu_contato, ''));
  v_pedido   text := btrim(coalesce(seu_pedido, ''));
  v_hoje     date := (now() at time zone 'America/Sao_Paulo')::date;
  v_cliente  uuid;
  v_trabalho uuid;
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
              where p.contato = lower(v_contato) and p.recebido_em > now() - interval '10 minutes') then
    raise exception 'pedido_repetido';
  end if;

  if (select count(*) from public.pedidos_orcamento p
       where p.recebido_em > now() - interval '1 day') >= 20 then
    raise exception 'pedidos_demais';
  end if;

  insert into public.clientes (nome, contato)
  values (v_nome, v_contato)
  returning id into v_cliente;

  -- entra no topo da lista, com prazo para hoje para aparecer no Início
  insert into public.trabalhos (nome, tipos, cliente_id, proximo_passo, prazo, posicao)
  values ('Orçamento: ' || v_nome, array['cliente'], v_cliente, 'Responder pedido de orçamento', v_hoje,
          (select coalesce(min(t.posicao), 1) - 1 from public.trabalhos t))
  returning id into v_trabalho;

  insert into public.conversas (cliente_id, trabalho_id, data, anotacao)
  values (v_cliente, v_trabalho, v_hoje, 'Pedido pelo site: ' || v_pedido);

  insert into public.pedidos_orcamento (contato, trabalho_id)
  values (lower(v_contato), v_trabalho);
end;
$$;

revoke execute on function public.pedir_orcamento(text, text, text) from public;
grant execute on function public.pedir_orcamento(text, text, text) to anon, authenticated;

commit;

-- Conferência: deve mostrar `protegida = true` e `visitante_le_tabela = false`.
select relrowsecurity as protegida,
       has_table_privilege('anon', 'public.pedidos_orcamento', 'select') as visitante_le_tabela
  from pg_class
 where oid = 'public.pedidos_orcamento'::regclass;
