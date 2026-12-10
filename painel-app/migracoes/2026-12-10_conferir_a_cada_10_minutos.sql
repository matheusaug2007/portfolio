-- Agendamento da conferência dos sites. Rodar uma vez no SQL Editor do Supabase
-- (projeto portfolio). Faz duas coisas:
--   1. conserta a chave da chamada, que estava inválida (o agendamento recebia 401);
--   2. passa a conferir a cada 10 minutos (antes era de 6 em 6 horas).
-- O segredo x-segredo que já está no agendamento não muda.
-- A chave abaixo é a "anon", que é pública: pode ficar no repositório.

select cron.alter_job(
  job_id := jobid,
  schedule := '*/10 * * * *',
  command := regexp_replace(
    regexp_replace(command, '("Authorization"\s*:\s*"Bearer )[^"]*"', '\1' || chave || '"'),
    '("apikey"\s*:\s*")[^"]*"', '\1' || chave || '"')
)
from cron.job,
  (select 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZtdGtlbXl2cGVzZHVvYWRieGNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM5MjE2MDEsImV4cCI6MjEwOTQ5NzYwMX0.xgVAqEx6wsHEioQKmLiLw5Nfz9H_DWedMupKus_HtKc' as chave) as publica
where jobname = 'conferir-sites-6h';

select jobname, schedule, active from cron.job where jobname = 'conferir-sites-6h';
