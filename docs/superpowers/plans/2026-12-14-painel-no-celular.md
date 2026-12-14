# Painel no celular: plano

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** facilitar o uso do painel no celular sem mudar o computador.
**Architecture:** um hook `useCelular()` decide o que muda abaixo de 900px; um componente `Seletor` substitui as abas que rolam e serve de menu "mover".
**Tech Stack:** React 19, react-router, dnd-kit, motion, Vite.
**Spec:** `docs/superpowers/specs/2026-12-14-painel-no-celular-design.md`

## Global Constraints
- Só abaixo de 900px (`max-width: 899px`). No computador nada muda.
- Sem mudança no banco, nas funções do Supabase ou em dependências.
- Endereços atuais mantidos.

## Review Focus
- Buscar um projeto que não é Ativo: a busca procura em todos os status (menos arquivados).
- Link "A receber": mostra finalizados com dinheiro pendente.
- Status sem nenhum projeto: o seletor continua visível, para dar para sair.
- Tocar no botão de mover não abre o projeto nem começa um arraste.
- Salvar a Conta com campo errado: a tela rola até o campo.

## Teste
O projeto não tem suíte de testes. A verificação é `npm run build` mais um roteiro de navegador (fora do repositório) com o Supabase simulado, em 390px e 1280px, cobrindo os itens acima.

### Task 1: Barra, Conta e Portfólio
**Files:** criar `src/lib/celular.ts`, `src/componentes/Seletor.tsx`; mudar `Casca.tsx`, `AbasPortfolio.tsx`, `telas/Inicio.tsx`, `telas/Orcamentos.tsx`, `estilos.css`.
**Produces:** `useCelular(): boolean`; `Seletor({ nome, opcoes: {valor, rotulo, quantidade?, status?}[], ativa, aoTocar, icone? })`; `AbasPortfolio({ children? })`.
- [ ] Barra: Início, Projetos, +, Portfólio, Calendário, em 5 colunas iguais; Portfólio vai para `/orcamentos` se houver novos, fica marcado em `/portfolio*` e `/orcamentos*` e leva a bolinha.
- [ ] Foto no topo do Início abre `/conta`.
- [ ] No celular `AbasPortfolio` é um `Seletor` (Orçamentos, Projetos, Textos, Tecnologias, Seções); Orçamentos usa título "Portfólio" com os dois seletores.
- [ ] Verificar e commit.

### Task 2: Projetos
**Files:** mudar `telas/Projetos.tsx`, `Grade.tsx`, `CartaoProjeto.tsx`, `estilos.css`.
**Produces:** `Grade({ ..., aoMover?: (trabalho, status) => void })`.
- [ ] Celular: sem Grade/Quadro; status padrão `ativo` (`todos` se houver busca ou "A receber"); `Seletor` de status.
- [ ] Cartão curto com botão de mover; a alça de arraste é o link; mover avisa com Desfazer.
- [ ] Verificar e commit.

### Task 3: Conta
**Files:** mudar `telas/Conta.tsx`, `estilos.css`.
- [ ] Celular: foto menor ao lado do nome, três partes abertas, sem link do Portfólio, rolar até o primeiro erro.
- [ ] Verificar e commit.

### Task 4: Publicar o compilado
- [ ] `npm run build`, commit de `painel/`, push e texto do PR.
