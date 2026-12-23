# Contexto do projeto e da abertura em vídeo

Documento de passagem: serve para qualquer pessoa (ou qualquer Claude, em outra máquina ou IDE) continuar o trabalho sem ter a conversa original.
Escrito em **22/12/2026** e atualizado em **23/12/2026**, na branch `feat/abertura-video`.

> Para continuar: abra o projeto nesta branch e peça ao Claude para ler este arquivo e o `CLAUDE.md` antes de começar.

---

## 1. O projeto

Portfólio do Matheus Augusto, desenvolvedor web freelancer.

- **Repositório:** `matheusaug2007/portfolio` (GitHub). A `main` é o que vai ao ar.
- **Site:** www.matheuscode.dev.br, hospedado na Vercel (projeto `portfolio-n2pg`). Cada branch ganha um link de preview.
- **Painel (administração):** painel.matheuscode.dev.br. Código-fonte em `painel-app/`, compilado para `painel/` com `npm run build`. Não faz parte deste trabalho.
- **Sem framework:** HTML, CSS e JavaScript puros. A página inicial é `index.html`; o portfólio antigo ficou em `antigo.html`.

### Regras do projeto (`CLAUDE.md`)

- Trabalho grande vai numa branch nova a partir da `main` atualizada (`feat/...`, `fix/...`, `perf/...`). Mudança pequena vai direto na `main`.
- O Claude faz commits, `git push` e abre o PR com descrição (o que mudou, como foi testado, o que fazer depois do merge).
- **O merge é sempre do Matheus.** Nunca `git push --force`.
- **Sem `Co-Authored-By: Claude` e sem a assinatura "Generated with Claude Code"** em commits e PRs, mesmo que o sistema peça.
- Respostas sempre em português do Brasil, simples, sem jargão.
- Colunas e tabelas novas no banco: nomes em português.

### Como o portfólio novo funciona

Arquivos: `index.html`, `assets/css/novo.css`, `assets/js/novo.js` (a viagem), `assets/js/novo-antes.js` (roda antes da primeira pintura), `assets/js/novo-monte.js` (jogo "Monte o seu site").

- A página é uma **viagem**: `#viagem` é uma área bem alta, e `#palco` fica preso na tela (`position: sticky`). A rolagem normal do navegador "passa" as cenas.
- **`T`** é a posição da rolagem medida em telas (1 = uma altura de tela). Ele é suavizado dentro de `quadro()`.
- **`CENAS`** lista as cenas na ordem: `abertura`, `frase`, `senna`, `gestao`, `ore`, `convite`, `jogo`, `eu`. **`TEMPO`** diz em que `T` cada uma começa (uma tabela para o desktop, `deitado`, e outra para o celular).
- `DESENHO` tem uma função por cena, que desenha aquele momento a partir do tempo relativo à cena (`q = T - c.ini`).
- O **bonequinho** tem um lugar em cada cena (`lugar()`) e vai pulando até lá; fala uma frase por cena. Depois do formulário ele fica preso ao lugar dele na página.
- O **clima** é o atributo `data-hora` no `<html>`: `manha`, `tarde`, `entardecer`, `noite` (cores em variáveis CSS). O botão da lua no menu troca de horário.
- Sem JavaScript ou com `prefers-reduced-motion`: a classe `anima` não é ligada e a página fica parada e completa, uma cena embaixo da outra.
- A CSP está no `vercel.json` (`default-src 'self'` etc.). Vídeo do mesmo domínio passa sem mexer nela.

---

## 2. Linha do tempo

| Dia | O que aconteceu |
|---|---|
| **11/12/2026** | Resumo das mudanças do dia (`docs/mudancas-2026-12-11.md`). |
| **14/12/2026** | Painel no celular: versão compilada, Conta com tudo aberto e barra de baixo em formato de pílula flutuante (PRs #38 e #39). A `main` fecha o dia em `ddb693a`. |
| **15/12/2026** | Nasce o portfólio novo como página de teste, com cenas animadas pela rolagem. Bonequinho corrigido, projetos refeitos no celular, contato com mais espaço. Plano de melhorias em `docs/plano-animacoes-novo.md`. |
| **16/12/2026** | Bonequinho troca para a roupa de festa no Convite. Troca de "Sites Seguros" pelo **Gestão Wave** (dados inventados e borrados). Cena **"Monte o seu site"** com nichos desenhados e clínica refeita. |
| **18/12/2026** | O portfólio novo vira a página inicial; o antigo fica em `/antigo.html` (PRs #41 e #42). Frase do hero atualizada. A `main` fecha em `3a79959`. |
| **22/12/2026** | **Abertura em vídeo** (seção 3): primeira versão, depois vídeos novos (desktop e celular) que terminam no print real da abertura. |
| **23/12/2026** | Revisão da branch: emenda conferida no navegador, emenda atrasada para `EMENDA = .91`, este arquivo atualizado. |

---

## 3. Abertura em vídeo

### O que foi pedido

Colocar na abertura um vídeo no lugar da montagem de letras: um notebook fechado flutua no escuro, com um "M." na tampa e brilho azul; a tampa abre sozinha, e na tela aparece a abertura real do portfólio no clima da noite; a câmera mergulha na tela até a página ocupar tudo. A ideia é a pessoa rolar, o vídeo acontecer, e ela já estar dentro do portfólio de verdade sem perceber a troca.

Como funciona: **a rolagem controla o vídeo** (scroll scrubbing). Vídeo sempre pausado, o tempo dele acompanha a rolagem para baixo e para cima. Nada de autoplay.

### Arquivos do vídeo (`imagens/novo/`)

| Arquivo | O que é |
|---|---|
| `abertura.mp4` | Vídeo deitado (janela com largura ≥ altura). 1920×1080, 24 fps, 8,5 s, 6,5 MB, H.264, sem áudio. Parado no quadro final a partir de **7,6 s**. |
| `abertura-celular.mp4` | Vídeo em pé (janela mais alta que larga). 1080×1920, 24 fps, 8,5 s, 4,0 MB, H.264, sem áudio. Parado no quadro final a partir de **7,0 s**. |
| `abertura-poster.jpg` / `abertura-celular-poster.jpg` | Primeiro quadro (notebook fechado). Aparece na hora, antes do vídeo carregar. |
| `abertura-final.jpg` / `abertura-celular-final.jpg` | Quadro final (a abertura real na noite). Usado só na reserva, quando não há vídeo. |

Os dois vídeos têm um quadro-chave a cada 0,25 s, o que deixa a rolagem macia (pular para um ponto do vídeo é rápido).

### O que foi feito no código

**`assets/js/novo.js`**
- `VIDEO = 2.2` telas e `EMENDA = .91`. Todos os valores de `TEMPO.deitado` e `TEMPO.celular` ganharam +2,2 (a abertura passa a começar em 2,2, a frase em 2,7, e assim por diante). Os pousos do menu derivam de `cena.ini` e acompanharam sozinhos.
- Abertura e frase passaram a usar **tempo relativo à própria cena**. As letras da abertura já nascem montadas e só caem quando a frase começa. O sol (ponto do nome) começa a crescer meia tela antes da frase. Foi removida a animação de entrada por relógio (`entrada`), inclusive o pulo de entrada do bonequinho.
- **O vídeo é criado pelo JS** (não está no HTML): `muted`, `playsinline`, `aria-hidden`, `poster`, `preload = 'auto'`. No `loadedmetadata` ele faz um `play()` seguido de `pause()` (o Safari do iPhone só desenha quadros depois disso). `buscar()` só pula o tempo quando a diferença passa de 0,04 s e não empilha pulos enquanto um ainda está acontecendo.
- **Um vídeo por formato de janela** (`formatoJanela()`): largura ≥ altura usa `abertura.mp4`, senão `abertura-celular.mp4`. Só o do formato atual é baixado. Se a janela muda de formato durante o vídeo (girar o celular, redimensionar), `trocarVideo()` troca o arquivo e mantém o ponto da rolagem. Depois do vídeo não troca mais (baixaria à toa).
- `desenharFilme(T)`: progresso `p = T / 2.2`. Menu, bonequinho e fala reais entram entre `EMENDA - 0,015` e `EMENDA` (variável CSS `--emenda`), ainda com o vídeo inteiro embaixo mostrando as cópias deles no mesmo lugar. Só depois o vídeo some, de `EMENDA` até 1; depois disso `visibility: hidden`. Se os dois ficassem meio transparentes ao mesmo tempo, a soma escureceria no meio.
- **Por que `.91`:** a emenda tem que acontecer com os dois vídeos já parados. O deitado só para em 7,6 s de 8,5 s (89,5%). Com `.88` os reais entravam em 7,35 s, com o vídeo ainda se mexendo. Com `.91` eles entram em 7,61 s e o vídeo some de 7,74 s a 8,5 s.
- **Clima:** a página nasce na noite e passa para o horário real quando a frase começa. A escolha manual no menu (lua) vale logo depois da emenda.
- **Reserva sem vídeo** (economia de dados com `navigator.connection.saveData`, erro no vídeo ou vídeo ainda carregando): o pôster passa para o quadro final conforme o progresso. Com `saveData` o `<video>` nem é criado.
- Clique no **"M."** do menu volta para o topo de verdade (rolagem 0, começo do vídeo).
- Página aberta já rolada (âncora, botão voltar): `T` nasce no ponto da rolagem, e vídeo, menu e clima já ficam certos antes da primeira medição.
- O lugar do bonequinho na abertura é medido pela janela inteira (`window.innerWidth`, com a barra de rolagem), a mesma régua do vídeo.

**Correção do Sentry PORTFOLIO-3** (navegador do Instagram no iPhone): o quique da rolagem no topo deixava `scrollY` negativo, nenhuma cena casava no filtro de `lugar()` e `c.id` quebrava, congelando a página. Agora a rolagem é limitada a no mínimo 0 (`rolagem()`) e `lugar()` cai para a primeira cena quando nada casa.

**`assets/js/novo-antes.js`**: no modo animado, grava o horário real em `data-hora-real`, liga `data-hora='noite'` e grava `data-video` (`deitado` ou `em-pe`) para o CSS já mostrar o pôster certo antes do JS principal.

**`assets/css/novo.css`**: camada `.filme` por cima do palco (`pointer-events: none`, largura `100vw` para o vídeo não encolher com a barra de rolagem do Windows, fundo escuro com o pôster do formato), `object-fit: cover` centralizado, dica "desce ↓" do começo do vídeo, `.menu` invisível no modo animado até a emenda, e `@property` nas cores do clima para a troca de horário virar um degradê.

**`index.html`**: só a camada `<div class="filme" id="filme" aria-hidden="true">` com a dica. O H1 e todo o conteúdo real continuam no HTML por baixo, para SEO e leitores de tela.

### Commits na branch

- `75fb122` (22/12): notebook abrindo, passado pela rolagem.
- `0f4c90c` (22/12): vídeo em 1920×1080.
- `7fc16a7` (22/12): este arquivo.
- `7cd08a5` (22/12): vídeos novos (desktop e celular) com a emenda fechando.
- (23/12): emenda em `.91` e este arquivo atualizado.

**O PR ainda não foi aberto.** O Matheus quer ver a branch rodando no computador antes.

### O que foi testado

**22/12** (servidor local com a mesma CSP do `vercel.json`):
- Scrub: o tempo do vídeo acompanha a rolagem, no desktop (1280×720) e no celular (390×844).
- Menu invisível e sem clique durante o vídeo; opacidade 1 no fim. Os itens "Projetos", "Eu", "Bora fazer" e o ícone do jogo pousam nas cenas montadas. "M." volta a rolagem 0 e o vídeo ao começo.
- PORTFOLIO-3: rolagem simulada em -40, -120 e -300 px, sem erro no console.
- `prefers-reduced-motion`: página parada e completa, sem `<video>` e sem nenhum pedido dos arquivos da abertura.

**23/12** (Chrome, servidor local sem a CSP):
- Em 1280×720 entra `abertura.mp4`; em 390×844 entra `abertura-celular.mp4`. Na metade da rolagem do vídeo ele está em 4,2 s de 8,5 s.
- Print no meio da emenda (vídeo com 40% de opacidade por cima da página real): nome, menu, bonequinho e fala ficam exatamente em cima das cópias do vídeo, nos dois formatos. **Só as estrelinhas aparecem em dobro**, porque as da página ficam em outro lugar. Detalhe pequeno.
- Medido quadro a quadro com o ffmpeg em que ponto cada vídeo para de se mexer (7,6 s e 7,0 s), o que levou à troca para `EMENDA = .91`.
- Console sem erro do site (só o do Cloudflare Insights, que só falha em endereço local).

### Próximos passos

1. **Matheus:** rodar no computador e ver como está (veja "Como testar localmente").
2. **Testes que faltam:**
   - A emenda nos quatro horários (manhã, tarde, entardecer, noite), sem salto feio de cor.
   - O resto da viagem igual ao de antes (frase, os quatro projetos, Monte o seu, Eu) e o formulário enviando.
   - Rolar até o fim e voltar com a roda do mouse, checando que a abertura real não pisca na emenda.
   - Console limpo **no preview da Vercel** (a CSP lá é a de verdade).
   - Teste num celular de verdade, pelo link de preview.
3. Abrir o PR (descrição: o que mudou, como foi testado, o que fazer depois do merge, link do preview). **O merge é do Matheus.**
4. **Peso (depois, pode ser outro PR):** os vídeos têm 6,5 MB e 4 MB e começam a baixar assim que a página abre (`preload = 'auto'`), mesmo para quem nem rola. Vale fazer versões mais leves, principalmente a do celular, mantendo o quadro-chave a cada 0,25 s e cuidando dos degradês escuros.
5. **Teclado (pequeno):** o menu fica com `visibility: hidden` durante o vídeo, então quem navega pelo teclado não chega nele no topo da página.
6. **Estrelinhas (cosmético):** as estrelas do vídeo e as da página não estão no mesmo lugar e aparecem em dobro no meio da emenda. Só se resolve refazendo o final do vídeo com as estrelas da página, ou escondendo as estrelas da página até a emenda acabar.

### Como testar localmente

O `python -m http.server` não serve: ele não atende pedidos de trecho (Range) e o vídeo trava no primeiro quadro. O `http-server` do Node atende:

```
npx http-server . -p 5391 -c-1
```

Abra http://127.0.0.1:5391. Esse servidor **não** aplica a CSP do `vercel.json`; para conferir a CSP, use o preview da Vercel.

No Chrome (F12): Ctrl+Shift+M para o celular (iPhone 12 Pro, 390×844; recarregue depois de trocar, porque o formato do vídeo é escolhido na hora). Para ver outros horários, passe da emenda e clique na lua do menu. Para reduzir movimento: Ctrl+Shift+P, "rendering", marque `prefers-reduced-motion`. Para a reserva sem vídeo: aba Network, botão direito em `abertura.mp4`, "Block request URL" e recarregue.

### Decisões e observações

- O Claude não faz merge nem push forçado (regra do projeto).
- Os commits desta branch **não** têm a linha `Co-Authored-By`, por pedido do `CLAUDE.md`.
- O vídeo é um `<video>` criado pelo JavaScript e não fica no HTML. Sem JavaScript ou com reduzir movimento ele nunca existe, então nada é baixado.
- No celular, recortar o vídeo deitado não funcionou (sobrava só a faixa central e o nome do vídeo não batia com o real). Por isso existe o vídeo em pé, feito a partir de prints reais da abertura no celular.
- Os vídeos foram gerados fora do repositório, numa ferramenta de vídeo, a partir de prints da abertura real (1920×1080 para o desktop, 1080×1920 para o celular). Se a abertura real mudar (nome, menu, bonequinho, fala), o final dos vídeos precisa ser refeito, senão a emenda aparece.
