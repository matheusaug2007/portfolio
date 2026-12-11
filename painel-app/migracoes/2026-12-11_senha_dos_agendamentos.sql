-- Troca a senha dos agendamentos (a que vai no cabeçalho x-segredo) por uma aleatória
-- e passa a guardá-la no cofre do Supabase (Vault), em vez de escrita dentro de cada agendamento.
--
-- COMO USAR (nada disso fica salvo neste arquivo):
--   1. Gere a senha nova e deixe copiada (ela não aparece na tela):
--        $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); ([BitConverter]::ToString($b) -replace '-','').ToLower() | Set-Clipboard
--   2. No Supabase: Edge Functions > Secrets > CONFERIR_SEGREDO > editar > colar > salvar.
--   3. No SQL Editor, cole ESTE script, troque COLE_A_SENHA_AQUI pela mesma senha (Ctrl+V,
--      entre as aspas) e rode. Não salve o arquivo com a senha colada.
--
-- Os passos 2 e 3 têm que ser feitos um logo depois do outro: entre um e outro, as
-- conferências automáticas são recusadas (e simplesmente tentam de novo na próxima vez).

do $$
declare
  nova constant text := 'COLE_A_SENHA_AQUI';
  v_id uuid;
  agendamento record;
  novo text;
begin
  if nova = 'COLE_A_SENHA_AQUI' or length(nova) < 32 then
    raise exception 'Cole a senha nova no lugar de COLE_A_SENHA_AQUI (32 letras ou mais).';
  end if;

  -- Guarda no cofre (ou troca, se já existir).
  select id into v_id from vault.secrets where name = 'segredo_cron';
  if v_id is null then
    perform vault.create_secret(nova, 'segredo_cron', 'Senha que os agendamentos usam para chamar as funções');
  else
    perform vault.update_secret(v_id, nova);
  end if;

  -- Os agendamentos passam a ler a senha do cofre na hora de chamar a função.
  for agendamento in
    select jobid, jobname, command from cron.job
    where jobname in ('conferir-sites-6h', 'resumo-diario', 'notas-google')
  loop
    if agendamento.command like '%segredo_cron%' then continue; end if;
    novo := regexp_replace(
      agendamento.command,
      ',"x-segredo":"[^"]*"\}''::jsonb',
      '}''::jsonb || jsonb_build_object(''x-segredo'', (select decrypted_secret from vault.decrypted_secrets where name = ''segredo_cron''))'
    );
    if novo = agendamento.command then
      raise exception 'Não achei a senha no agendamento %: nada foi trocado.', agendamento.jobname;
    end if;
    perform cron.alter_job(agendamento.jobid, command := novo);
  end loop;
end $$;
