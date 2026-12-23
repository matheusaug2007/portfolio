# Pedido de orçamento em forma de conversa

Data: 23/12/2026. Branch: `feat/orcamento-conversa`.

## Por quê

Muita gente chega ao fim do portfólio e não manda nada: nem o formulário, nem o WhatsApp.
O campo "Sua ideia" em branco trava (a pessoa não sabe o que escrever), e pedir o telefone
logo no começo parece compromisso demais. O objetivo é que mais gente chegue ao fim e mande o pedido.

## O que muda (aprovado pelo Matheus)

No lugar do formulário da seção "Bora fazer o seu?" entra uma conversa, uma pergunta por vez,
com respostas de tocar:

1. Pra que é o site? (barbearia, restaurante, loja, clínica, outro)
2. Você já tem site? (não / tenho, mas quero refazer)
3. O que não pode faltar? (vários: agenda, cardápio/preços, fotos, avaliações, mapa, WhatsApp, loja online)
4. Pra quando? (urgente / este mês / sem pressa)

No fim: resumo do pedido e **faixa de preço** ("fica entre R$ X e R$ Y"), com o aviso de que
o valor final sai na conversa. Só então vêm duas saídas:

- **"Me chama você"**: nome e WhatsApp ou e-mail. Vai para o painel como hoje.
- **"Prefiro chamar no WhatsApp"**: abre o WhatsApp com o resumo já escrito. Não pede dado nenhum.

Quem jogou "Monte o seu site" começa a conversa com as respostas do jogo já marcadas e vai direto ao resumo.

## Regras

- Sem JavaScript: o formulário antigo continua lá e funciona (a conversa só aparece quando o JS liga).
- Botão "Voltar" em toda pergunta. Dá para mudar qualquer resposta.
- O banco não muda: o resumo vira o texto do pedido na função `pedir_orcamento` que já existe.
  Nenhuma migração.
- Faixas de preço ficam num lugar só no código, fáceis de trocar.

## Abordagens consideradas

- **Conversa com respostas de tocar (escolhida).** Mais leve e mais divertida; combina com o bonequinho e com o jogo.
- Formulário em várias etapas: funciona, mas continua com cara de formulário.
- Manter o formulário e pôr um questionário em cima: duas coisas fazendo o mesmo trabalho, confunde.

## Decisões do Claude (o Matheus pode trocar)

- **Faixas de preço iniciais** (chute para testar, ajustar antes de ir ao ar): base por tipo de site
  mais um valor por recurso pesado (agenda, loja online). Refazer site custa igual a um novo. Urgente soma 20%.
- O bonequinho grande continua ao lado, como hoje; as perguntas aparecem como balões de conversa.
- A conversa grava no Umami as etapas ("orcamento: passo N") para dar para ver onde as pessoas param.

## Fica com quem constrói

Visual exato dos balões e botões, animação de entrada de cada pergunta e textos finais.
