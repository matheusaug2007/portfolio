# Calendário: anotações, lembretes e Google Agenda

**Para quê:** marcar algo no painel e isso cair na agenda, sem usar dois lugares.

## O que entra
- Clicar num dia e adicionar: título, horário (opcional), projeto (opcional) e anotação. Editar, apagar, marcar como feito.
- Lembretes aparecem no calendário, no Início e no e-mail da manhã.
- Google Agenda nos dois sentidos: o que é criado no painel vai para o Google (avisa 30 min antes; sem horário, dia inteiro com aviso na véspera); o que é criado no Google aparece no painel, só leitura.

## O que não entra
- Prazos e cobranças dos projetos não vão para o Google.
- Sem repetição de lembretes, sem vários calendários.

## Jeitos considerados
1. Botão "Adicionar ao Google Agenda": simples, mas manual e não atualiza.
2. Assinatura do calendário do painel: automático, mas só num sentido e com horas de atraso.
3. **Escolhido:** dois sentidos pela API do Google. Dá mais trabalho e exige criar um acesso no Google Cloud.

## Etapas
1. Lembretes no painel (tabela `lembretes`, telas, e-mail). Funciona sem Google.
2. Conexão com o Google (função no Supabase, login uma vez, `google_evento_id` na tabela). Se o Google falhar, o lembrete continua salvo no painel e aparece um aviso.
