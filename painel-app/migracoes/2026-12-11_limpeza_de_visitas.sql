-- Apaga sozinho os registros de visita com mais de 24 meses (prazo da Política de Privacidade).
-- Rodar no Supabase (SQL Editor) do projeto "portfolio".
--
-- Roda todo dia às 04:00 (horário do banco, UTC). Só mexe na tabela `visitas`:
-- não toca em pedidos de orçamento nem em clientes.
-- Pode ser rodado mais de uma vez.

do $$
begin
  if exists (select 1 from cron.job where jobname = 'limpar-visitas') then
    perform cron.unschedule('limpar-visitas');
  end if;
  perform cron.schedule(
    'limpar-visitas',
    '0 4 * * *',
    $cmd$delete from public.visitas where quando < now() - interval '24 months'$cmd$
  );
end $$;

-- Conferência: deve mostrar uma linha, `limpar-visitas`, ativa.
select jobname, schedule, active from cron.job where jobname = 'limpar-visitas';
