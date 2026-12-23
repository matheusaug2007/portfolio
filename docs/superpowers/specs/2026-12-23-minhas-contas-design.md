# Minhas contas: o financeiro pessoal no painel

**Para quê:** o Matheus não esquecer o que tem para pagar e o que tem para acertar com outras pessoas, e conseguir olhar para trás e ver quanto pagou em cada mês. É o dinheiro pessoal dele, separado do dinheiro dos projetos (as cobranças de clientes continuam onde estão).

## Objetivos
- Anotar contas a pagar (luz, internet, cartão...) com valor e vencimento, e marcar quando pagou.
- Contas que se repetem todo mês se renovam sozinhas ao serem pagas.
- Anotar acertos com pessoas: quanto eu devo a alguém, ou quanto alguém me deve.
- Ser lembrado: contas e acertos com data aparecem no Calendário, no Início e no e-mail da manhã, incluindo um aviso na véspera do vencimento.
- Histórico das contas pagas, mês a mês, com o total de cada mês.

## Fora do escopo
- Saldo do banco, quanto tem na conta, ligação com banco ou cartão.
- Anotar cada gasto do dia a dia (café, mercado): não é um controle de gastos completo.
- Categorias, gráficos, orçamento do mês, metas.
- Parcelas com fim marcado ("3 de 10"): uma conta que se repete continua até o Matheus desligar a repetição.
- Pagamento parcial de acerto: se pagou metade, edita o valor.

## O que faria isso dar errado mesmo funcionando
- Ter que preencher muita coisa para anotar uma conta: anotar precisa ser tão rápido quanto anotar uma cobrança hoje (nome, valor, data e pronto).
- O pessoal se misturar com o trabalho: o "A receber" do Início e as cobranças dos projetos não podem somar contas pessoais.
- Qualquer pessoa além do Matheus conseguir ler esses dados.

## Jeitos considerados
1. **Escolhido:** duas tabelas novas (`contas` e `acertos`), uma aba própria, e o Calendário, o Início e o e-mail da manhã passam a ler essas tabelas. Dá mais trabalho e exige rodar uma migração, mas trata repetição e acertos sem data do jeito certo e mantém o pessoal separado.
2. Usar a tabela `lembretes` com um tipo "Conta" e uma coluna de valor. Menos trabalho, mas acertos sem data não se encaixam, a repetição fica improvisada e a aba seria só um filtro do Calendário.
3. Usar a tabela `cobrancas`. Ela pertence a um projeto (`trabalho_id` obrigatório): misturaria o dinheiro pessoal com o dos clientes.

## Como o Matheus usa

### A aba
Rota `/contas`, nome **Minhas contas**, ícone de carteira (`Wallet` do lucide).
- **Computador:** entra no menu lateral, depois do Calendário.
- **Celular:** a barra de baixo está cheia. A aba abre por um cartão no Início, no mesmo estilo do cartão de Visitas (`ChamadaVisitas`): "R$ 330 para pagar nesta semana · 1 atrasada", ou "Nada para pagar nesta semana".

```
Minhas contas
┌────────────────────────────────────────────┐
│ Este mês: R$ 1.840 a pagar · 2 atrasadas   │
│ Eu devo: R$ 300   ·   Me devem: R$ 150     │
├────────────────────────────────────────────┤
│ A PAGAR                              [+]   │
│ ● Internet      R$ 120   venceu há 2 dias  │
│ ● Luz           R$ 210   vence amanhã      │
│ ○ Cartão        R$ 1.510 vence dia 10  ↻   │
├────────────────────────────────────────────┤
│ ACERTOS                              [+]   │
│ Devo ao João    R$ 300   "almoço + uber"   │
│ Ana me deve     R$ 150                     │
├────────────────────────────────────────────┤
│ HISTÓRICO                                  │
│ ▸ Dezembro      R$ 1.920 pagos             │
│ ▸ Novembro      R$ 1.870 pagos             │
└────────────────────────────────────────────┘
```

### Contas a pagar
- Nova conta: nome, valor, vencimento e "repete todo mês" (ligado/desligado). Anotação opcional. Os atalhos de data seguem o padrão das cobranças (`SeletorData` com atalhos).
- Lista das contas não pagas, ordenada por vencimento. Atrasadas no topo e em vermelho; as que estão perto do vencimento em destaque, usando o mesmo `urgencia()` de hoje.
- Tocar numa conta abre para editar ou apagar.
- **Paguei:** marca `paga_em` com a data de hoje e mostra o aviso com "Desfazer", como nas cobranças. A conta sai da lista e vai para o histórico.
- **Repetição:** ao pagar uma conta que repete, nasce a conta do mês seguinte, com o mesmo nome, valor, anotação e dia do mês. O mês seguinte conta a partir do vencimento, não do dia em que pagou: pagar a de dezembro com atraso, em janeiro, gera a de janeiro. Se o dia não existir no mês (31 em fevereiro), usa o último dia do mês. O valor pode ser editado depois (a luz muda todo mês). Ao desfazer o pagamento, a conta do mês seguinte que nasceu dele é apagada, se ainda não tiver sido paga.
- Para parar de repetir (cancelou um serviço), desliga a repetição ou apaga a conta em aberto.

### Acertos
- Novo acerto: pessoa, valor, quem deve (eu devo / me devem), data opcional (até quando acertar) e anotação.
- Lista dos acertos em aberto, os com data primeiro.
- **Acertado:** marca `acertado_em` com aviso e "Desfazer". Acertos resolvidos ficam numa linha recolhida "Acertados" no fim da seção.

### Resumo no topo
- **Este mês a pagar:** soma das contas não pagas que vencem até o fim do mês atual, incluindo as atrasadas. Mais a quantidade de atrasadas.
- **Eu devo / Me devem:** soma dos acertos em aberto de cada lado.

### Histórico
- As contas pagas, agrupadas pelo mês em que foram pagas (`paga_em`), do mais recente para o mais antigo, com o total de cada mês. Cada mês abre e mostra as contas com nome, valor e dia do pagamento.

### Onde mais aparece
- **Calendário:** contas não pagas no dia do vencimento ("R$ 210 · Luz") e acertos em aberto com data, cada um com a cor do seu tipo.
- **Início:** contas e acertos com data entram na agenda (Atrasado / Esta semana / Depois) e podem virar o destaque. O texto diz "Pagar R$ 210 · Luz" (nunca "Receber"). O número "A receber" continua somando só as cobranças dos projetos.
- **E-mail da manhã** (`resumo-diario`):
  - "Para resolver": contas atrasadas, as que vencem hoje e as que vencem **amanhã** (é o aviso na véspera). Mesma regra para acertos com data. A ação no recado é "pagar R$ 210 da Luz" ou "acertar R$ 300 com o João".
  - "Próximos dias": as que vencem de 2 a 7 dias.
  - O link leva para `#/contas`.

## Banco de dados
Migração nova em `painel-app/migracoes/2026-12-23_minhas_contas.sql`, no mesmo molde de `2026-12-14_lembretes.sql`: só cria, pode rodar mais de uma vez, termina com a conferência de proteção.

```
contas
  id               uuid, chave
  nome             text, obrigatório
  valor            numeric(12,2), maior que zero
  vencimento       date, obrigatório
  repete_todo_mes  boolean, padrão false
  anotacao         text, padrão ''
  paga_em          date, vazio enquanto não pagou
  veio_de          uuid → contas(id), on delete set null: a conta paga que gerou esta
  dia_do_vencimento smallint 1–31: o dia em que ela vence; a do dia 31 volta para o 31 depois de fevereiro
                   (acrescentado na revisão; só muda quando o vencimento é editado)
  criado_em        timestamptz

acertos
  id               uuid, chave
  pessoa           text, obrigatório
  valor            numeric(12,2), maior que zero
  eu_devo          boolean: true = eu devo à pessoa; false = a pessoa me deve
  data             date, opcional
  anotacao         text, padrão ''
  acertado_em      date, vazio enquanto está em aberto
  criado_em        timestamptz
```

- Proteção igual à de `lembretes`: RLS ligada, política "só administrador" com `private.is_admin()`, `revoke all` de `anon`, e grants só para `authenticated`.
- Índices em `contas (vencimento)`, `contas (paga_em)` e `acertos (data)`.
- Um tipo novo em `tipos_lembrete` com `chave = 'conta'` (nome "Conta pessoal", uma cor da lista `CORES` ainda não usada pelos tipos iniciais, como Laranja `#eb9a6b`), para a cor no Calendário ser editável como Prazo e Cobrança. Isso exige trocar a checagem de `chave` para aceitar `'conta'`. Acertos usam o mesmo tipo. Ele não pode ser apagado, como os outros dois com chave.

## Como fica no código (o que já foi decidido)
- Os dados entram no `ProvedorDados` (`src/dados/Dados.tsx`) como os lembretes: se a tabela não existir ainda (migração não rodada), o painel abre sem eles e sem erro.
- A tela muda na hora e o banco grava logo atrás, como no resto do painel.
- Tipos em `src/dados/tipos.ts` com os mesmos nomes das colunas.
- `montarAgenda` (`src/lib/agenda.ts`) ganha os tipos de item `conta` e `acerto`. `Destaque`, `LinhaAgenda` e o Calendário tratam esses tipos ("Pagar"/"Acertar").
- A conta de "próximo vencimento" (mesmo dia no mês seguinte, ou último dia do mês) fica numa função pequena e separada, para poder ser testada sozinha.

## Para quem vai construir decidir
- A divisão em componentes da tela nova e os detalhes de estilo, seguindo `estilos.css` e os componentes que já existem (`Expansivel`, `SeletorData`, `Escolhas`, `Interruptor`, `Avisos`).
- Como testar a conta do próximo vencimento: o `painel-app` não tem testes hoje.

## Depois do merge (do Matheus)
1. Rodar `painel-app/migracoes/2026-12-23_minhas_contas.sql` no SQL Editor do Supabase.
2. Publicar de novo a função `resumo-diario` no Supabase.
3. A pasta `painel/` já vai compilada no PR.
