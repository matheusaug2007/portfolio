-- E-mail quando chega um pedido de orçamento.
-- Rodar no Supabase (SQL Editor) do projeto "portfolio", depois de
-- 2026-12-11_pedido_de_orcamento.sql e de publicar a função "avisar-orcamento".
-- Pode ser rodado mais de uma vez.
--
-- A chave abaixo é a "anon", que é pública: pode ficar no repositório.

begin;

-- Quando o e-mail do pedido saiu. Vazio: ainda não saiu.
alter table public.pedidos_orcamento add column if not exists avisado_em timestamptz;

create or replace function private.avisar_orcamento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chave constant text := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZtdGtlbXl2cGVzZHVvYWRieGNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM5MjE2MDEsImV4cCI6MjEwOTQ5NzYwMX0.xgVAqEx6wsHEioQKmLiLw5Nfz9H_DWedMupKus_HtKc';
begin
  -- A chamada sai em segundo plano: quem pediu o orçamento não fica esperando.
  perform net.http_post(
    url := 'https://vmtkemyvpesduoadbxca.supabase.co/functions/v1/avisar-orcamento',
    body := jsonb_build_object('pedido', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', chave, 'Authorization', 'Bearer ' || chave),
    timeout_milliseconds := 15000
  );
  return new;
exception when others then
  -- Problema no aviso não pode fazer o pedido se perder.
  raise warning 'não deu para avisar o orçamento: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists pedidos_orcamento_avisar on public.pedidos_orcamento;
create trigger pedidos_orcamento_avisar
  after insert on public.pedidos_orcamento
  for each row
  execute function private.avisar_orcamento();

commit;

-- Conferência: deve mostrar uma linha, `pedidos_orcamento_avisar`.
select tgname as gatilho
  from pg_trigger
 where tgrelid = 'public.pedidos_orcamento'::regclass and not tgisinternal;
