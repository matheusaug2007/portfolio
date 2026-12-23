# Pedido de orçamento em forma de conversa: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o formulário da seção "Bora fazer o seu?" por uma conversa de tocar, que termina num resumo com faixa de preço e duas saídas (painel ou WhatsApp).

**Architecture:** A conta (faixa de preço e texto do resumo) fica num arquivo pequeno, sem tela, testado com `node --test`. A conversa é outro arquivo que desenha as perguntas e, no fim, reaproveita o formulário que já existe (`#quoteForm` + `orcamento.js`) para enviar ao painel. O jogo "Monte o seu site" passa as respostas por um evento.

**Tech Stack:** HTML, CSS e JavaScript puros (sem framework, sem dependências). Testes com `node:test` (Node 24).

**Spec:** `docs/superpowers/specs/2026-12-23-orcamento-conversa-design.md`

## Global Constraints

- Sem dependências novas e sem etapa de build no site.
- O banco não muda: o envio continua pela função `pedir_orcamento(seu_nome, seu_contato, seu_pedido)`; `seu_pedido` tem de 5 a 2000 caracteres.
- Sem JavaScript, o formulário antigo aparece e funciona como hoje.
- Textos da tela em português do Brasil, simples. Número do WhatsApp: `5544999071031`.
- Faixas de preço num único objeto, fácil de trocar.

## Review Focus

- Pessoa volta e troca o tipo de site depois de marcar recursos: os recursos marcados continuam valendo e o preço recalcula.
- Pessoa não marca nenhum recurso no passo 3: pode seguir; o preço é só a base.
- Vindo do "Monte o seu site" duas vezes seguidas: a segunda vez substitui as respostas, não soma.
- Envio falha (sem internet, pedido repetido): a mensagem de erro do `orcamento.js` aparece e dá para tentar de novo ou ir pelo WhatsApp.
- Celular estreito (360 px): botões de resposta quebram linha sem sair da tela.

---

### Task 1: A conta (preço e resumo)

**Files:**
- Create: `assets/js/orcamento-conta.js`
- Test: `tests/orcamento-conta.test.js`

**Interfaces:**
- Produces: `window.OrcamentoConta` (no navegador) e `module.exports` (no Node) com:
  - `PRECOS`: `{ base: { barbearia, restaurante, loja, clinica, outro }: [min, max], extras: { agenda: [min,max], loja_online: [min,max] }, urgente: 1.2 }`
  - `TIPOS`: lista `{ id, nome }` com ids `barbearia, restaurante, loja, clinica, outro`
  - `RECURSOS`: lista `{ id, nome }` com ids `agenda, lista, fotos, depo, mapa, whats, loja_online` (mesmos ids de bloco do jogo, mais `loja_online`)
  - `calcularFaixa(respostas) -> [min, max]` (inteiros, arredondados para a centena)
  - `formatarFaixa([min, max]) -> "R$ 1.200 a R$ 2.000"`
  - `montarResumo(respostas) -> string`
  - `respostas = { tipo: string, temSite: 'nao'|'refazer', recursos: string[], prazo: 'urgente'|'mes'|'sem_pressa' }`

Valores iniciais (chute, o Matheus ajusta): base barbearia `[900, 1500]`, restaurante `[900, 1500]`, clinica `[1200, 2000]`, loja `[1500, 2800]`, outro `[900, 1800]`; extras agenda `[400, 800]`, loja_online `[800, 1500]`; os outros recursos não somam. Urgente multiplica por `1.2`. Refazer custa igual a novo.

- [ ] **Step 1: Testes que falham** em `tests/orcamento-conta.test.js`:
  - `calcularFaixa({ tipo: 'barbearia', temSite: 'nao', recursos: ['fotos'], prazo: 'mes' })` → `[900, 1500]`
  - com `recursos: ['agenda']` → `[1300, 2300]`
  - com `recursos: ['agenda', 'loja_online']`, tipo `loja` → `[2700, 5100]`
  - `prazo: 'urgente'`, tipo `clinica`, sem recursos → `[1400, 2400]` (1440 e 2400 arredondados para a centena mais próxima)
  - tipo desconhecido usa a base de `outro`
  - `formatarFaixa([1300, 2300])` → `'R$ 1.300 a R$ 2.300'`
  - `montarResumo(...)` contém o nome do tipo, os nomes dos recursos e o prazo; tem de 5 a 2000 caracteres; sem recursos não aparece "com".
- [ ] **Step 2:** `node --test tests/` → FAIL (arquivo não existe).
- [ ] **Step 3:** Implementar `assets/js/orcamento-conta.js` como IIFE que coloca o objeto em `window` quando existe e em `module.exports` quando existe.
- [ ] **Step 4:** `node --test tests/` → todos PASS.
- [ ] **Step 5:** Commit `Orçamento em conversa: conta da faixa de preço e do resumo`.

### Task 2: A conversa na tela

**Files:**
- Create: `assets/js/orcamento-conversa.js`
- Modify: `index.html` (seção `#bora`: caixa `<div class="conversa" id="conversa" hidden>` antes do `#quoteForm`; scripts `orcamento-conta.js` e `orcamento-conversa.js` antes de `orcamento.js`)
- Modify: `assets/css/novo.css` (balões, botões de resposta, resumo, versão celular dentro do `@media` que já existe perto da linha 460)

**Interfaces:**
- Consumes: `window.OrcamentoConta` (Task 1); `#quoteForm`, `#pedido`, `#quoteStatus` e o envio do `orcamento.js` (sem mudar esse arquivo).
- Produces: escuta `window` evento `orcamento:preencher` com `detail = { tipo, recursos }`: marca as respostas, pula para o passo 4 se já houver tipo (o prazo ainda falta) e rola até `#bora`.

Comportamento:
- Ao carregar: tira o `hidden` da conversa e põe a classe `com-conversa` no `#bora`, que esconde o `#quoteForm` (sem JS nada disso acontece e o formulário fica visível).
- Passos 1 a 4 conforme a spec. Cada passo: balão do bonequinho com a pergunta, botões de resposta (passo 3 marca vários e tem "Seguir"), botão "Voltar" a partir do passo 2. As respostas já dadas ficam como balões do visitante acima.
- Passo 5 (resumo): texto de `montarResumo`, faixa de `formatarFaixa(calcularFaixa(...))`, aviso "O valor final sai na nossa conversa.", e dois botões: "Me chama você" e "Prefiro chamar no WhatsApp".
- "Me chama você": coloca o resumo em `#pedido`, esconde o rótulo de "Sua ideia" (classe no label) e mostra o `#quoteForm` dentro da conversa. O `orcamento.js` faz o resto.
- "Prefiro chamar no WhatsApp": link `https://wa.me/5544999071031?text=` + `encodeURIComponent('Olá, Matheus! ' + resumo + ' Faixa: ' + faixa)`, abre em aba nova.
- `window.umami?.track('orcamento passo', { passo })` a cada passo novo.
- Foco vai para o primeiro botão de cada passo novo (teclado e leitor de tela); a caixa tem `aria-live="polite"`.

- [ ] **Step 1:** HTML e scripts no `index.html`.
- [ ] **Step 2:** `orcamento-conversa.js` com os passos acima.
- [ ] **Step 3:** CSS. Usar as cores do clima (`--acento`, `--tinta`, `--ceu`) para funcionar em manhã, tarde, entardecer e noite.
- [ ] **Step 4: Conferir no navegador** (servidor local, Playwright): percorrer 1→5 no desktop (1440×900) e no celular (390×844); tirar foto do resumo nos dois; conferir "Voltar", troca de tipo com recursos marcados, zero recursos, link do WhatsApp com o texto certo; com JavaScript desligado o formulário antigo aparece. Para não criar pedido de verdade no painel, testar "Me chama você" só até o formulário aparecer preenchido (sem enviar).
- [ ] **Step 5:** Commit `Orçamento em conversa: perguntas de tocar no lugar do formulário`.

### Task 3: Ligação com o "Monte o seu site"

**Files:**
- Modify: `assets/js/novo-monte.js` (função `pedir()`, perto da linha 219)

**Interfaces:**
- Consumes: evento `orcamento:preencher` (Task 2).

- [ ] **Step 1:** Em `pedir()`, além de preencher `#pedido` como hoje, disparar `orcamento:preencher` com `{ tipo: tipo.id, recursos: blocos escolhidos menos 'topo' }`. Se a conversa existir, ela cuida da rolagem e do foco; o `setTimeout` que foca o nome só roda quando o formulário está visível.
- [ ] **Step 2: Conferir no navegador:** montar uma barbearia com agenda e fotos, tocar "Quero esse de verdade": a conversa abre no passo do prazo com tipo e recursos marcados; repetir com restaurante e ver que substitui.
- [ ] **Step 3:** Commit `Orçamento em conversa: o jogo Monte o seu site começa a conversa preenchida`.
