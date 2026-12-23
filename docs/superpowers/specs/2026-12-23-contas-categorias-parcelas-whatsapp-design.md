# Minhas contas: categorias, parcelas e cobrança pelo WhatsApp

Continuação de `2026-12-23-minhas-contas-design.md`. Pedido do Matheus: cobrar um acerto pelo WhatsApp,
contas em parcelas e poder criar categorias para as contas.

## Por que

- Anotar e controlar os gastos: saber para onde o dinheiro vai (categorias) e não esquecer compra parcelada.
- Cobrar quem deve sem digitar a mensagem toda vez.

## O que entra

**Categorias (só para contas)**
- Tabela nova `categorias` (`nome`, `cor`, `posicao`), igual aos tipos de lembrete: o Matheus cria, renomeia,
  troca a cor e apaga. Vem com cinco iniciais (Moradia, Cartão, Assinaturas, Transporte, Saúde), que ele pode mudar.
- A conta ganha `categoria_id` (opcional). Apagar a categoria não apaga as contas: elas ficam sem categoria.
- No formulário da conta: bolinhas de categoria para escolher (tocar de novo tira).
- Na linha da conta: bolinha colorida e o nome da categoria.
- A conta do mês seguinte herda a categoria.
- No Histórico, cada mês mostra quanto foi pago em cada categoria.
- O editor de categorias abre pelo botão "Categorias" no alto da aba.

**Parcelas**
- A conta ganha `parcela` (a de agora) e `parcelas` (o total). As duas vazias: sem parcelas.
- Só vale para conta que repete todo mês. No formulário, "Em parcelas" pede "Quantas vezes" (2 a 99)
  e "Esta é a parcela" (começa em 1; dá para começar em 3 de 12 para uma compra que já andou).
- A linha mostra "3 de 12". Ao pagar a de número 12, não nasce a do mês seguinte e o aviso diz que foi a última.
  Ao pagar as outras, a seguinte nasce com a parcela + 1.

**Cobrar pelo WhatsApp**
- O acerto ganha `telefone` (opcional, com máscara `(11) 91234-5678`). O campo só aparece em "Me devem".
- No acerto em aberto de "Me devem" com telefone válido, aparece um botão "Cobrar" que abre o WhatsApp
  com a mensagem pronta: "Oi, Maria! Passando para lembrar dos R$ 50 que combinamos até 30 de dezembro. Obrigado!"
  Nada é enviado sozinho: o Matheus lê e envia.

## Não entra

- Categoria nos acertos, filtro da lista por categoria, gráficos, e-mail do resumo do mês.
- Mudar o e-mail da manhã.
- Cobrança automática (enviar sem o Matheus tocar no botão).

## Escolhas feitas (para o Matheus corrigir se quiser)

- Categorias são só das contas, não dos acertos.
- As cinco categorias iniciais são sugestão; o Matheus muda no editor.
- A parcela atual pode ser editada na própria conta, para acertar caso a contagem saia do lugar.
- O telefone fica no acerto, não numa agenda de contatos.

## Banco

Migração `painel-app/migracoes/2026-12-24_categorias_parcelas_whatsapp.sql`, só cria e acrescenta,
não mexe nas contas existentes. Quem decide quando rodar é o Matheus.
