-- Correções do aviso por e-mail.
-- Rodar no SQL Editor do Supabase (projeto portfolio), ANTES de publicar a função
-- "conferir-sites" nova. Pode ser rodado mais de uma vez.

begin;

-- 1) Guarda se a queda de um site já foi avisada por e-mail. Com isso a função
--    reenvia quando o envio falha, e só avisa "voltou" quando o site responde normal.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'verificacoes' and column_name = 'avisado_fora'
  ) then
    alter table public.verificacoes add column avisado_fora boolean not null default false;
    -- Quem está fora agora já recebeu o e-mail pela função antiga.
    update public.verificacoes set avisado_fora = true where tipo = 'site' and estado = 'erro';
  end if;
end $$;

-- 2) O agendamento passa a esperar 30 segundos pela resposta. A conferência de um
--    site fora do ar tenta duas vezes e pode levar uns 25. O resto do comando
--    (endereço e segredo) não muda.
select cron.alter_job(
  job_id := jobid,
  command := case
    when command ~* 'timeout_milliseconds'
      then regexp_replace(command, '(timeout_milliseconds\s*(:=|=>)\s*)\d+', '\130000', 'i')
    else regexp_replace(command, '(net\.http_post\s*\()', '\1timeout_milliseconds := 30000, ', 'i')
  end
)
from cron.job
where jobname = 'conferir-sites-6h';

commit;

-- Conferência: deve mostrar tempo_limite = 30000. (Não mostra o segredo.)
select jobname,
       schedule,
       substring(command from 'timeout_milliseconds\s*(?::=|=>)\s*(\d+)') as tempo_limite
  from cron.job
 where jobname = 'conferir-sites-6h';
