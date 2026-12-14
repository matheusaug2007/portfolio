# Painel no celular

**Para quê:** no celular o painel dá mais trabalho que no computador: a barra de baixo está apertada, mudar o status de um projeto exige arrastar por uma tela comprida, os filtros rolam para o lado e a Conta esconde tudo.

**Regra principal:** tudo abaixo vale só para telas com menos de 900px. No computador nada muda.

## O que entra
- **Barra de baixo:** Início, Projetos, + (no meio), Portfólio, Calendário.
- **Conta:** abre pela foto no canto de cima do Início.
- **Orçamentos:** ficam dentro do Portfólio. A bolinha de orçamento novo vai para o ícone do Portfólio, e com orçamento novo o Portfólio já abre nos Orçamentos.
- **Filtros:** um botão com a escolha atual abre a lista completa de baixo. Vale para o status dos Projetos, a situação dos Orçamentos e as partes do Portfólio (Orçamentos, Projetos, Textos, Tecnologias, Seções).
- **Projetos:** sem Grade/Quadro. Uma lista de cartões curtos, um status por vez (começa em Ativos; "Todos" continua na lista). Cada cartão tem um botão de mover que mostra os quatro status; mover pode ser desfeito. Segurar e arrastar continua mudando a ordem.
- **Conta:** foto menor ao lado do nome; Dados, Contato e Sobre já abertos; sem o link do Portfólio.

## O que não entra
- Nenhuma mudança no banco ou nas funções do Supabase.
- Nenhuma mudança no visual do computador.

## Jeitos considerados
- **Barra:** tirar Conta, Calendário ou Orçamentos. **Escolhido:** sair a Conta, e o Portfólio entrar no lugar dos Orçamentos.
- **Mudar status:** colunas que abrem e fecham (continua arrastando); área de soltar durante o arraste (continua arrastando); **escolhido:** um status por vez com botão de mover.
- **Filtros:** todas as opções sempre à vista (ocupa espaço); **escolhido:** botão que abre a lista.
- **Conta:** uma tela por parte (continua exigindo toques); **escolhido:** tudo aberto.

## Cuidados
- Os endereços continuam os mesmos (`/orcamentos`, `/portfolio`, `/projetos?status=`), então os links do Início e dos e-mails seguem funcionando.
- O link "A receber" do Início mostra todos os status, para não esconder dinheiro de projeto finalizado.
- A pasta `painel/` é gerada por `npm run build`: nenhuma outra branch do painel pode estar aberta ao mesmo tempo.
