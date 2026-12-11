# Jurídico e LGPD do portfólio (documento interno)

Não é publicado (`docs` está no `.vercelignore`). Não guarde aqui dado pessoal de cliente.
Última revisão: 11/12/2026. Revisar a cada mudança no formulário, nas visitas ou nos fornecedores.

Responsável (controlador): Matheus Augusto Lopes de Oliveira, Mandaguari/PR.
Contato público de privacidade: matheus.augusto5117@gmail.com. Sem CNPJ informado: não exibir CNPJ.
Páginas públicas: `privacidade.html` e `termos.html`. Se mudar algo aqui, mude lá (e a data).

## 1. Inventário de dados

| Origem | Dados | Onde fica | Quem acessa |
|---|---|---|---|
| Formulário de orçamento (`assets/js/orcamento.js` → função `pedir_orcamento`) | nome, WhatsApp ou e-mail, mensagem, data/hora, situação e anotações (as duas últimas, só minhas) | Supabase, tabela `pedidos_orcamento` | só o administrador (RLS) |
| Aviso por e-mail (função `avisar-orcamento`) | nome, contato e mensagem do pedido | caixa de e-mail do dono, enviado pelo Resend | eu |
| Cliente (quando fecha) | nome, contato, conversas, cobranças, trabalhos | Supabase: `clientes`, `conversas`, `trabalhos`, `cobrancas` | só o administrador |
| Visitas (`assets/js/visitas.js` → `registrar_visita`) | código aleatório do visitante, ação, projeto clicado, origem (utm/site anterior), celular/computador, data/hora. **Sem IP, sem nome** | Supabase, tabela `visitas` | só o administrador; resumo no e-mail diário |
| Navegador do visitante | `visita-codigo` (localStorage), `visita-contados` (sessionStorage), `theme`, `hidden-sections` | navegador | o próprio visitante |
| Navegador do dono | login do painel (no endereço do painel) e cookie `visita-dono` | meu navegador | eu |
| Estatísticas | visitas somadas | Umami (cloud.umami.is), Cloudflare Web Analytics | eu |
| Erros | mensagem, pilha, navegador (sem usuário, cookies, query string, corpo de requisição; e-mails mascarados; sem replay) | Sentry | eu |
| Acesso técnico | IP, navegador, página | logs da Vercel, do Supabase e dos demais | fornecedores |

Fontes externas carregadas pelo navegador (recebem o IP): Google Fonts, Cloudflare cdnjs (Font Awesome).
Prévias dos projetos (iframes): sites meus na Netlify e na Vercel, com políticas próprias.

## 2. Fornecedores (operadores)

Supabase (banco), Vercel (hospedagem), Resend (e-mail de aviso), Umami, Cloudflare, Sentry, Google Fonts, Netlify/Vercel (prévias).
Conferir de vez em quando: região do Supabase, retenção de logs na Vercel, retenção de eventos no Sentry,
e se o Sentry está com **"Prevent Storing of IP Addresses"** ligado (Settings → Security & Privacy).

## 3. Finalidade e base legal

- Responder pedido de orçamento e montar proposta: procedimentos preliminares de contrato (art. 7º, V).
- Segurança, limite de envios, correção de erros, estatísticas de visita: legítimo interesse (art. 7º, IX). Os dados são mínimos e sem identificação direta.
- Cliente: execução de contrato (V), obrigação legal/fiscal (II), exercício regular de direitos (VI).
- Não há marketing, venda de dados, newsletter nem decisão automatizada. Não há cookie não essencial, por isso não há banner. **Se um dia entrar cookie/ferramenta de publicidade ou rastreio, criar banner e rever a política antes.**

## 4. Prazos de guarda e como cumprir

| Dado | Prazo | Como cumprir hoje |
|---|---|---|
| Pedido que não virou cliente | até 12 meses após o último contato | **manual**: revisar o painel (aba Orçamentos) todo mês e apagar os antigos |
| Cliente | durante a relação + prazo legal | revisar ao encerrar o trabalho |
| Visitas | 24 meses | migração `painel-app/migracoes/2026-12-11_limpeza_de_visitas.sql` (job `limpar-visitas`). **Rodar no SQL Editor.** O site só existe com visitas desde 12/2026, então nada passa de 24 meses antes de 12/2028 |
| Logs e erros | 90 dias ou o prazo do fornecedor | depende da configuração do Sentry/Vercel; conferir nos painéis deles |

## 5. Pedido de um titular (resposta em até 15 dias)

1. Anotar a data em que o e-mail chegou. O prazo de 15 dias corridos conta daí.
2. Confirmar quem é a pessoa: responder ao mesmo contato que ela usou no pedido; se houver dúvida, pedir uma confirmação simples (sem exigir documento além do necessário).
3. Procurar no painel: Orçamentos e Clientes (pelo nome/contato). Visitas só se ela informar o código `visita-codigo`.
4. Procurar também no e-mail (avisos do Resend) e, se tiver, no Sentry.
5. Atender:
   - confirmar/acessar: enviar um resumo dos dados que tenho, em linguagem simples;
   - corrigir: ajustar no painel;
   - excluir: apagar no painel e no e-mail; manter só o que a lei obriga (ex.: dado fiscal de cliente), explicando o motivo;
   - limitar/opor-se: parar o uso baseado em legítimo interesse e registrar;
   - revogar consentimento: se for a base, parar o uso.
6. Responder por escrito dentro do prazo e anotar (data, pedido, o que foi feito) neste registro interno, **sem dados pessoais**.

## 6. Incidente de segurança

1. **Conter**: trocar as chaves/senhas envolvidas (Supabase, Resend, Vercel, painel), revogar sessões, tirar do ar o que for preciso.
2. **Entender**: o que aconteceu, quando, quais dados (pedidos, clientes, visitas), quantas pessoas, se houve cópia ou só acesso. Guardar provas (logs, prints).
3. **Avaliar o risco**: dado de contato/mensagem exposto a terceiros pode gerar dano (golpe, constrangimento)? Se **houver risco ou dano relevante** às pessoas, comunicar.
4. **Comunicar em até 3 dias úteis** a contar do conhecimento do incidente: a **ANPD** (formulário de comunicação de incidente no site gov.br/anpd) e as **pessoas afetadas** (e-mail ou WhatsApp que elas deram), dizendo: o que aconteceu, quais dados, o que fazer para se proteger, o que já foi feito e um contato.
5. **Corrigir** a causa e reforçar (migração SQL, atualização, troca de senha).
6. **Registrar** o incidente, a decisão (comunicou ou não, e por quê) e o que mudou. Manter o registro mesmo quando não for preciso comunicar.

## 7. Revisão periódica

- A cada mês: apagar pedidos antigos do item 4.
- A cada mudança do site: conferir se a política ainda descreve o que o site faz (formulário, visitas, scripts de terceiros, CSP em `vercel.json`).
- A cada ano: rever fornecedores e prazos.
