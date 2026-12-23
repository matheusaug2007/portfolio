# Minhas contas: plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** uma aba "Minhas contas" no painel para contas a pagar (com repetição mensal), acertos com pessoas e histórico das contas pagas, que também aparecem no Calendário, no Início e no e-mail da manhã.

**Arquitetura:** duas tabelas novas (`contas`, `acertos`) carregadas pelo `ProvedorDados` como os lembretes, com a mesma gravação otimista. As regras de data e de soma ficam num arquivo puro (`src/lib/contas.ts`), testado com `node --test`. `montarAgenda` ganha os tipos `conta` e `acerto`, e a partir dele o Calendário e o Início já mostram tudo. O e-mail (`resumo-diario`) lê as duas tabelas por conta própria.

**Ferramentas:** React 19, react-router 8 (hash), Supabase JS 2, lucide-react, motion. Node 24 roda os testes `.ts` sem compilar.

**Desenho:** `docs/superpowers/specs/2026-12-23-minhas-contas-design.md`

## Regras gerais

- Tabelas e colunas em português, sem jargão: `contas`, `acertos`, `nome`, `valor`, `vencimento`, `repete_todo_mes`, `anotacao`, `paga_em`, `veio_de`, `pessoa`, `eu_devo`, `data`, `acertado_em`, `criado_em`.
- A migração não é aplicada: só o arquivo é criado. Quem roda é o Matheus.
- A função `resumo-diario` muda só no arquivo. Quem publica é o Matheus.
- Textos da tela em português simples. "Pagar" para conta, nunca "Receber". O "A receber" do Início continua somando só `cobrancas`.
- Sem a migração rodada, o painel abre normal (sem contas) e o e-mail continua indo.
- `npm run build` compila para `../painel/`, e a pasta compilada vai no PR.
- Commits sem `Co-Authored-By` e sem assinatura do Claude. PR sem "Generated with Claude Code".
- `src/lib/contas.ts` não importa nenhum valor em tempo de execução, só `import type`, para o `node --test` rodar sem empacotador.

## Pontos de atenção na revisão

1. Conta que repete paga com atraso: a próxima conta a partir do **vencimento**, não do dia do pagamento (teste na Tarefa 2).
2. Dia 29 a 31 em mês mais curto vira o último dia do mês, e dezembro passa para janeiro do ano seguinte (testes na Tarefa 2).
3. Pagar, desfazer e pagar de novo não pode criar duas contas para o mês seguinte (regra na Tarefa 3, verificada na mão na Tarefa 7).
4. Tabelas ainda não criadas: o painel abre, a aba aparece vazia e o e-mail sai sem as contas (Tarefas 3 e 6).
5. "Este mês a pagar" soma também as atrasadas de meses anteriores (teste na Tarefa 2).

---

### Tarefa 1: Migração

**Arquivos:**
- Criar: `painel-app/migracoes/2026-12-23_minhas_contas.sql`

- [ ] **Passo 1: Escrever a migração** no molde de `2026-12-14_lembretes.sql` (begin/commit, `if not exists`, conferência no fim), com as colunas e restrições do desenho:
  - `contas`: `valor numeric(12,2) not null check (valor > 0)`, `nome text not null check (btrim(nome) <> '')`, `vencimento date not null`, `repete_todo_mes boolean not null default false`, `anotacao text not null default ''`, `paga_em date`, `veio_de uuid references public.contas (id) on delete set null`, `criado_em timestamptz not null default now()`.
  - `acertos`: `pessoa` (mesma checagem do nome), `valor` (mesma checagem), `eu_devo boolean not null`, `data date`, `anotacao`, `acertado_em date`, `criado_em`.
  - Índices: `contas (vencimento)`, `contas (paga_em)`, `contas (veio_de)`, `acertos (data)`.
  - Política "so administrador" com `private.is_admin()`, `revoke all ... from anon, authenticated` e grant de select/insert/update/delete para `authenticated`, nas duas tabelas.
  - `tipos_lembrete`: trocar a checagem de `chave` para `chave in ('prazo', 'cobranca', 'conta')`. Usar `drop constraint if exists tipos_lembrete_chave_check` e depois `add constraint`. Inserir `('Conta pessoal', '#eb9a6b', 'conta', 7)` só se ainda não existir um tipo com `chave = 'conta'`.
  - Conferência: `protegida` e `visitante_le_tabela` das duas tabelas, e se o tipo `conta` existe.
- [ ] **Passo 2: Conferir** que o arquivo só cria coisas, que pode ser rodado duas vezes sem erro (todo `create` com `if not exists`, todo `policy` com `drop ... if exists` antes) e que não apaga nada.
- [ ] **Passo 3: Commit** `Minhas contas: migração das tabelas contas e acertos`

### Tarefa 2: Regras das contas (arquivo puro e testes)

**Arquivos:**
- Criar: `painel-app/src/lib/contas.ts`
- Criar: `painel-app/testes/contas.test.ts`
- Modificar: `painel-app/package.json` (script `"test": "node --test testes/"`)
- Modificar: `painel-app/src/dados/tipos.ts` (tipos abaixo)

**Interfaces:**
- Produz, em `tipos.ts`:
  ```ts
  export interface Conta { id: string; nome: string; valor: number; vencimento: string; repete_todo_mes: boolean; anotacao: string; paga_em: string | null; veio_de: string | null }
  export interface Acerto { id: string; pessoa: string; valor: number; eu_devo: boolean; data: string | null; anotacao: string; acertado_em: string | null }
  ```
  e `TipoLembrete['chave']` passa a ser `'prazo' | 'cobranca' | 'conta' | null`.
- Produz, em `contas.ts` (datas sempre `"AAAA-MM-DD"`, `hoje` sempre passado como parâmetro):
  - `proximoVencimento(vencimento: string): string`
  - `contaSeguinte(conta: Conta, id: string): Conta`: mesma conta no `proximoVencimento`, com `paga_em: null` e `veio_de: conta.id`.
  - `resumo(contas: Conta[], acertos: Acerto[], hoje: string): { aPagar: number; atrasadas: number; euDevo: number; meDevem: number }`. `aPagar` soma as não pagas com vencimento até o último dia do mês de `hoje`. `atrasadas` conta as não pagas com vencimento antes de `hoje`.
  - `daSemana(contas: Conta[], hoje: string): { valor: number; atrasadas: number }`: não pagas com vencimento até `hoje + 7 dias`, atrasadas incluídas.
  - `historico(contas: Conta[]): { mes: string; total: number; contas: Conta[] }[]`: só as pagas, agrupadas por `paga_em.slice(0, 7)`, mês mais recente primeiro, e dentro do mês pela data de pagamento, a mais recente primeiro.

- [ ] **Passo 1: Escrever os testes que falham** em `testes/contas.test.ts` (`node:test` + `node:assert/strict`, importando `../src/lib/contas.ts`):
  - `proximoVencimento('2026-12-10') === '2027-01-10'`
  - `proximoVencimento('2027-01-31') === '2027-02-28'`; `proximoVencimento('2028-01-31') === '2028-02-29'`; `proximoVencimento('2026-03-31') === '2026-04-30'`
  - `contaSeguinte` de uma conta com vencimento `2026-11-10` paga em `2026-12-05` → vencimento `2026-12-10`, `paga_em` null, `veio_de` igual ao id original, `id` igual ao passado.
  - `resumo` com hoje `2026-12-23`: não paga de `2026-11-05` (R$ 100) + não paga de `2026-12-30` (R$ 50) + não paga de `2027-01-02` (R$ 999) + paga de `2026-12-01` (R$ 70) → `aPagar 150`, `atrasadas 1`. Acertos: eu devo 300, me devem 150, um já acertado de 40 → `euDevo 300`, `meDevem 150`.
  - `daSemana` com hoje `2026-12-23`: vencimentos `2026-12-20` (10), `2026-12-30` (20), `2026-12-31` (40) → `{ valor: 30, atrasadas: 1 }`.
  - `historico`: pagas em `2026-11-03` (10), `2026-12-01` (20) e `2026-12-15` (5), mais uma não paga → `[{ mes: '2026-12', total: 25 }, { mes: '2026-11', total: 10 }]`, e dentro de dezembro a de `12-15` vem primeiro.
- [ ] **Passo 2: Rodar e ver falhar:** `cd painel-app && npm test`. Deve falhar porque `contas.ts` ainda não existe.
- [ ] **Passo 3: Escrever `contas.ts`** com as assinaturas acima. Fazer a conta das datas com `Date.UTC` sobre as partes da data, sem fuso. Último dia do mês: `new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()`.
- [ ] **Passo 4: Rodar e ver passar:** `npm test` deve dar tudo PASS, e `npx tsc --noEmit` sem erros.
- [ ] **Passo 5: Commit** `Minhas contas: regras de vencimento, resumo e histórico, com testes`

### Tarefa 3: Dados (carregar e gravar)

**Arquivos:**
- Modificar: `painel-app/src/dados/Dados.tsx`

**Interfaces:**
- Usa: `Conta`, `Acerto` e `contaSeguinte` (Tarefa 2).
- Produz em `useDados()`: `contas: Conta[]`, `acertos: Acerto[]` e
  ```ts
  criarConta(dados: Omit<Conta, 'id' | 'paga_em' | 'veio_de'>): void
  atualizarConta(id: string, mudancas: Partial<Omit<Conta, 'id'>>): void
  apagarConta(id: string): void
  /** Paga ou reabre. Ao pagar uma que repete, cria a do mês seguinte; ao reabrir, apaga essa se ainda não foi paga. */
  alternarConta(id: string): void
  criarAcerto(dados: Omit<Acerto, 'id' | 'acertado_em'>): void
  atualizarAcerto(id: string, mudancas: Partial<Omit<Acerto, 'id'>>): void
  apagarAcerto(id: string): void
  alternarAcerto(id: string): void
  ```

- [ ] **Passo 1: Carregar** com `carregarContas()` e `carregarAcertos()` no molde de `carregarLembretes` (`select('*')`, `console.warn` e `[]` se der erro). O `valor` vem do banco como texto (numeric): converter com `Number()`. Incluir as duas no `Promise.all` de `carregar()`, na `Base` e no valor inicial de `atual`.
- [ ] **Passo 2: Ações** no molde de `criarLembrete`, `atualizarLembrete`, `apagarLembrete` e `alternarPagamento`. Regra do `alternarConta`:
  - **Pagar:** grava `paga_em: hoje()`. Se `repete_todo_mes` estiver ligado e **não** existir conta com `veio_de === id`, cria `contaSeguinte(conta, novoId())`.
  - **Reabrir:** grava `paga_em: null` e apaga a conta com `veio_de === id`, se ela existir e ainda não estiver paga.
  - Cada gravação vai num `gravar()` separado, na ordem: atualizar e depois inserir ou apagar.
- [ ] **Passo 3: Conferir:** `npm run build` sem erros de tipo. Com `npm run dev`, o painel abre e o console mostra só o aviso de tabela inexistente para `contas` e `acertos`.
- [ ] **Passo 4: Commit** `Minhas contas: contas e acertos no carregamento e na gravação do painel`

### Tarefa 4: A aba Minhas contas

**Arquivos:**
- Criar: `painel-app/src/telas/Contas.tsx` (topo com resumo, seções A pagar, Acertos e Histórico)
- Criar: `painel-app/src/componentes/FormularioConta.tsx`, `LinhaConta.tsx`, `FormularioAcerto.tsx`, `LinhaAcerto.tsx`
- Criar: `painel-app/src/componentes/ChamadaContas.tsx`
- Modificar: `painel-app/src/main.tsx` (rota `{ path: 'contas', element: <TelaContas /> }`)
- Modificar: `painel-app/src/componentes/Casca.tsx` (`CONTAS = { para: '/contas', nome: 'Minhas contas', Icone: Wallet }` no menu lateral depois de `CALENDARIO`. Na barra de baixo, nada muda)
- Modificar: `painel-app/src/telas/Inicio.tsx` (`<ChamadaContas />` logo acima de `<ChamadaVisitas />`)
- Modificar: `painel-app/src/estilos.css`

**Interfaces:**
- Usa: as ações da Tarefa 3, mais `resumo`, `daSemana` e `historico` (Tarefa 2), com `hoje()` de `formatos.ts`.

- [ ] **Passo 1: Formulários.** `FormularioConta({ inicial, aoSalvar })` com nome, valor (`lerValor`; só salva com valor > 0 e nome preenchido), vencimento (`SeletorData` com atalhos Hoje / 7 dias / 30 dias), "Repete todo mês" (`Interruptor`) e anotação. `FormularioAcerto` com pessoa, valor, `Escolhas` "Eu devo" / "Me devem", data opcional e anotação. Os dois servem para criar e para editar, como `FormularioLembrete`.
- [ ] **Passo 2: Linhas.** `LinhaConta` no molde de `LinhaLembrete`: o círculo chama `alternarConta` e mostra o aviso "Conta paga" ou "Conta reaberta" com Desfazer. Uma conta que repete avisa "Conta paga · a de {porExtenso(próximo)} já está na lista". O texto abre a edição, que tem o botão Apagar com Desfazer. A data aparece com `quando()` e a cor vem de `urgencia()`. O ↻ aparece quando a conta repete. `LinhaAcerto` igual, com "Devo a {pessoa}" ou "{pessoa} me deve".
- [ ] **Passo 3: Tela.** O topo mostra `resumo()`: "Este mês: R$ X a pagar · N atrasadas" e "Eu devo: R$ · Me devem: R$" (escondendo o que for zero). Depois vêm as seções:
  - **A pagar:** as não pagas, por vencimento, com o botão + que abre `FormularioConta` dentro de um `Expansivel`.
  - **Acertos:** os em aberto, com data primeiro, e uma linha recolhida "Acertados (N)".
  - **Histórico:** um `Expansivel` por mês, com `nomeDoMes(mes)` e "R$ total pagos".
  - Com tudo vazio: "Nenhuma conta anotada".
- [ ] **Passo 4: Cartão do Início.** `ChamadaContas` no molde de `ChamadaVisitas`, com link para `/contas`. Usa `daSemana`: "R$ 330 para pagar nesta semana" mais "· 1 atrasada" (ou "N atrasadas"). Sem nada: "Nada para pagar nesta semana" e, embaixo, "Ver contas e acertos".
- [ ] **Passo 5: Conferir:** `npm run build` sem erros. Com `npm run dev`, a aba abre pelo menu e pelo cartão. Criar uma conta mostra a conta na lista na hora; o aviso "Não foi possível salvar" é esperado enquanto a tabela não existir. Testar com 390 px de largura e no computador.
- [ ] **Passo 6: Commit** `Minhas contas: a aba, o menu e o cartão no Início`

### Tarefa 5: Calendário e Início

**Arquivos:**
- Modificar: `painel-app/src/lib/agenda.ts`, `src/lib/tiposLembrete.ts`, `src/componentes/LinhaAgenda.tsx`, `src/componentes/ProximoCompromisso.tsx`, `src/telas/Calendario.tsx`, `src/telas/Inicio.tsx`

**Interfaces:**
- `Item['tipo']` ganha `'conta' | 'acerto'`.
- `montarAgenda(trabalhos, cobrancas, lembretes = [], contas: Conta[] = [], acertos: Acerto[] = []): Item[]`
  - Conta não paga → `{ chave: 'p'+id, destino: '/contas', tipo: 'conta', data: vencimento, projeto: nome, texto: 'Conta pessoal', valor }`
  - Acerto em aberto **com data** → `{ chave: 'a'+id, destino: '/contas', tipo: 'acerto', data, projeto: pessoa, texto: eu_devo ? 'Você deve' : 'Te deve', valor }`

- [ ] **Passo 1:** Fazer `montarAgenda` como acima. Em `tipoDoItem`, `conta` e `acerto` usam o tipo de `chave === 'conta'`. Em `LinhaAgenda.MARCAS`, `conta: { Icone: Wallet, nome: 'Conta' }` e `acerto: { Icone: HandCoins, nome: 'Acerto' }`.
- [ ] **Passo 2:** Os textos:
  - Calendário (`titulo`): `` `${moeda(valor)} · ${projeto}` `` para conta e acerto.
  - `ProximoCompromisso`: `Pagar ${moeda} · ${projeto}` para conta e `Acertar ${moeda} · ${projeto}` para acerto.
  - `Destaque` do Início: `Pagar ${moeda}` e `Acertar ${moeda}`, com o nome em cima, onde hoje fica o projeto.
- [ ] **Passo 3:** Passar `contas` e `acertos` nas três chamadas de `montarAgenda` (as duas do Calendário e a do Início). O total "A receber" do Início não muda.
- [ ] **Passo 4: Conferir:** `npm run build` sem erros. No `npm run dev`, uma conta criada na aba aparece no dia certo do Calendário, com a cor laranja (ou cinza, enquanto o tipo não existir), e na agenda do Início como "Pagar".
- [ ] **Passo 5: Commit** `Minhas contas: contas e acertos no Calendário e no Início`

### Tarefa 6: E-mail da manhã

**Arquivos:**
- Modificar: `painel-app/supabase-functions/resumo-diario.ts`

- [ ] **Passo 1:** Criar `contasPessoais(hoje)`, no molde de `lembretesAbertos`, que devolve `[]` se a consulta falhar. Ela lê as contas não pagas e os acertos em aberto com data, até 7 dias à frente, cada um com `dias = diasEntre(hoje, data)`.
- [ ] **Passo 2:** Em `pendencias`, logo depois dos lembretes, as contas e os acertos com `dias <= 1`:
  - Conta: `tipo 'Pagar'`, `cor '#c2410c'`, `titulo: "R$ 210 · Luz"`, `detalhe: 'Vence amanhã.' | 'Vence hoje.' | "Venceu há 2 dias."`, `link: ${PAINEL}#/contas`, `acao: "pagar R$ 210 da Luz"`.
  - Acerto: `tipo 'Acertar'`, mesma cor, `acao: "acertar R$ 300 com o João"`.
- [ ] **Passo 3:** Em `proximos`, os de `dias` entre 2 e 7: "Pagar R$ 210 · Luz" e "Acertar R$ 300 · João".
- [ ] **Passo 4: Conferir:** o arquivo não passa pelo `tsc` do painel. Ler o diff conferindo que nenhuma consulta nova derruba o resumo se der erro, e que todo texto do banco passa pelo `escapar()` como o resto já passa.
- [ ] **Passo 5: Commit** `Minhas contas: contas e acertos no e-mail da manhã`

### Tarefa 7: Compilar, conferir e abrir o PR

- [ ] **Passo 1:** `cd painel-app && npm test && npm run build`. Os testes devem passar e a pasta `../painel/` deve ser atualizada.
- [ ] **Passo 2: Conferir a tela** no `npm run dev`, com 390 px e com 1280 px: a aba, o cartão, o Calendário e o Início. Na aba, pagar, desfazer e pagar de novo uma conta que repete deixa uma conta só no mês seguinte.
- [ ] **Passo 3: Commit** da pasta `painel/` com a mensagem `Minhas contas: painel compilado`.
- [ ] **Passo 4:** `git push -u origin feat/financas-pessoais` e `gh pr create`. A descrição diz:
  - **O que mudou:** o que a aba faz.
  - **Como foi testado:** os testes e o que foi conferido na tela.
  - **Depois do merge:** (1) rodar `2026-12-23_minhas_contas.sql` no SQL Editor; (2) publicar `resumo-diario`; (3) criar uma conta que repete, pagar e ver a do mês seguinte aparecer.
  - Sem linha de assinatura do Claude.
