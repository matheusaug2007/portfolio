-- Agenda o resumo do dia por e-mail para as 7h30 (horário de Brasília).
-- Rodar no Supabase (SQL Editor) do projeto "portfolio", depois de publicar a
-- função "resumo-diario". Pode ser rodado mais de uma vez.
--
-- A chamada é copiada do agendamento que confere os sites, trocando só o endereço:
-- assim nenhuma chave ou segredo precisa ficar neste arquivo.

select cron.schedule(
  'resumo-diario',
  '30 10 * * *', -- o agendamento usa UTC: 10h30 UTC = 7h30 no Brasil
  replace(command, '/functions/v1/conferir-sites', '/functions/v1/resumo-diario')
)
from cron.job
where jobname = 'conferir-sites-6h';

-- Conferência: deve mostrar `resumo-diario`, `30 10 * * *` e ativo.
select jobname, schedule, active from cron.job where jobname = 'resumo-diario';
