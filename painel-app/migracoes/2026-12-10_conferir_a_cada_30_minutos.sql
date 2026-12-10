-- Conferir os sites a cada 30 minutos (antes era a cada 10).
-- Já aplicado no Supabase (projeto portfolio) em 10/12/2026.
-- Rodar depois de 2026-12-10_conferir_a_cada_10_minutos.sql.

select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'conferir-sites-6h'),
  schedule := '*/30 * * * *'
);

select jobname, schedule, active from cron.job where jobname = 'conferir-sites-6h';
