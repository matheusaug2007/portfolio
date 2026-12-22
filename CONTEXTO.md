# Contexto do projeto e da abertura em vídeo

Documento de passagem: serve para qualquer pessoa (ou qualquer Claude, em outra máquina ou IDE) continuar o trabalho sem ter a conversa original.
Escrito em **22/12/2026**, na branch `feat/abertura-video`.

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
| **22/12/2026** | Este trabalho: **abertura em vídeo** (seção 3). |

---

## 3. Abertura em vídeo (22/12/2026)

### O que foi pedido

Colocar na abertura um vídeo no lugar da montagem de letras: um notebook fechado flutua no escuro, com um "M." na tampa e brilho azul; a tampa abre sozinha, e na tela aparece a abertura real do portfólio no clima da noite; a câmera mergulha na tela até a página ocupar tudo. A ideia é a pessoa rolar, o vídeo acontecer, e ela já estar dentro do portfólio de verdade sem perceber a troca.

Como funciona: **a rolagem controla o vídeo** (scroll scrubbing). Vídeo sempre pausado, o tempo dele acompanha a rolagem para baixo e para cima. Nada de autoplay.

### Arquivos do vídeo (`imagens/novo/`)

| Arquivo | O que é |
|---|---|
| `abertura.mp4` | O vídeo. Hoje: 1920×1080, 30 fps, 7,2 s, 5,6 MB, H.264 (substituiu a versão 1280×720 de 1,7 MB). |
| `abertura-poster.jpg` | Primeiro quadro (notebook fechado). Aparece na hora, antes do vídeo carregar. |
| `abertura-final.jpg` | Usado só na reserva (sem vídeo). **Atenção:** é um quadro do meio da dissolvência do vídeo (por volta de 6,3 s), com tudo em dobro, e não o quadro final. Precisa ser refeito junto com o vídeo. |

### Atualização do computador (22/12/2026)

- Estávamos na `feat/portfolio-novo`, com a `main` local **9 commits atrás** da origem e sem divergir.
- `main` **antes:** `ddb693a`. **Depois** do `git pull --ff-only`: `3a79959`.
- O vídeo estava salvo como `abertura (1).mp4` e foi renomeado para `abertura.mp4`.
- Confirmado que era o portfólio novo: `#viagem`, `#palco`, `CENAS`/`TEMPO` em `novo.js`, `novo.css` e `imagens/novo/bonequinho.webp`.
- Branch criada a partir da `main` atualizada: `feat/abertura-video`.

### O que foi feito no código

**`assets/js/novo.js`**
- `VIDEO = 2.2` telas e `EMENDA = .88`. Todos os valores de `TEMPO.deitado` e `TEMPO.celular` ganharam +2,2 (a abertura passa a começar em 2,2, a frase em 2,7, e assim por diante). Os pousos do menu derivam de `cena.ini` e acompanharam sozinhos.
- Abertura e frase passaram a usar **tempo relativo à própria cena**. As letras da abertura já nascem montadas e só caem quando a frase começa. O sol (ponto do nome) começa a crescer meia tela antes da frase. Foi removida a animação de entrada por relógio (`entrada`), inclusive o pulo de entrada do bonequinho.
- **O vídeo é criado pelo JS** (não está no HTML): `muted`, `playsinline`, `aria-hidden`, `poster`, `preload = 'auto'`. No `loadedmetadata` ele faz um `play()` seguido de `pause()` (o Safari do iPhone só desenha quadros depois disso). `buscar()` só pula o tempo quando a diferença passa de 0,04 s e não empilha pulos enquanto um ainda está acontecendo.
- `desenharFilme(T)`: progresso `p = T / 2.2`. Opacidade do vídeo 1 até 0,88 e depois cai a 0 em 1; depois disso `visibility: hidden`. Menu, bonequinho e a fala só entram nesse mesmo intervalo (variável CSS `--emenda`).
- **Clima:** a página nasce na noite e passa para o horário real quando a frase começa. A escolha manual no menu (lua) vale logo depois da emenda.
- **Reserva sem vídeo** (economia de dados com `navigator.connection.saveData`, erro no vídeo ou vídeo ainda carregando): o pôster passa para o `abertura-final.jpg` conforme o progresso. Com `saveData` o `<video>` nem é criado.
- Clique no **"M."** do menu volta para o topo de verdade (rolagem 0, começo do vídeo).
- Página aberta já rolada (âncora, botão voltar): `T` nasce no ponto da rolagem, e vídeo, menu e clima já ficam certos antes da primeira medição.

**Correção do Sentry PORTFOLIO-3** (navegador do Instagram no iPhone): o quique da rolagem no topo deixava `scrollY` negativo, nenhuma cena casava no filtro de `lugar()` e `c.id` quebrava, congelando a página. Agora a rolagem é limitada a no mínimo 0 (`rolagem()`) e `lugar()` cai para a primeira cena quando nada casa.

**`assets/js/novo-antes.js`**: no modo animado, grava o horário real em `data-hora-real` e liga `data-hora='noite'`.

**`assets/css/novo.css`**: camada `.filme` por cima do palco (`pointer-events: none`, fundo escuro com o pôster), `object-fit: cover` centralizado, dica "desce ↓" do começo do vídeo, `.menu` invisível no modo animado até a emenda, e `@property` nas cores do clima para a troca de horário virar um degradê.

**`index.html`**: só a camada `<div class="filme" id="filme" aria-hidden="true">` com a dica. O H1 e todo o conteúdo real continuam no HTML por baixo, para SEO e leitores de tela.

### Commits na branch (já enviados ao GitHub)

- `75fb122` (22/12/2026): Abertura em vídeo: notebook abrindo, passado pela rolagem.
- `0f4c90c` (22/12/2026): Abertura em vídeo: vídeo em 1920x1080, mais nítido em telas grandes.

**Preview da Vercel** (commit `0f4c90c`, pronto): https://portfolio-n2pg-cz3l566sx-matheusaug2007s-projects.vercel.app

**O PR ainda não foi aberto**, porque a emenda ainda não está pronta (veja abaixo).

### O que foi testado (22/12/2026, servidor local com a mesma CSP do `vercel.json`)

- Scrub: o tempo do vídeo acompanha a rolagem (0 s, 3,59 s, 6,74 s, 7,19 s nos pontos 0%, 50%, 94% e 100%), no desktop (1280×720) e no celular (390×844).
- Menu invisível e sem clique durante o vídeo; opacidade 1 no fim. Os itens "Projetos", "Eu", "Bora fazer" e o ícone do jogo pousam nas cenas montadas. "M." volta a rolagem 0 e o vídeo ao começo.
- PORTFOLIO-3: rolagem simulada em -40, -120 e -300 px, sem erro no console.
- `prefers-reduced-motion`: página parada e completa, sem `<video>` e sem nenhum pedido dos arquivos da abertura.
- Console: sem erro de CSP e sem 404. O único erro é o do Cloudflare Insights, que só aparece em endereço local.

### Problema aberto: a emenda não é invisível

O último quadro do vídeo imita a abertura real, mas não é ela. A cor do fundo bate (`#0a1220`), mas:

- o nome do vídeo está uns 80 px mais à esquerda (o "M" fica cortado);
- o ponto fica solto, longe do "O";
- o bonequinho e a fala estão uns 100 px deslocados;
- o menu do vídeo não tem o ícone do jogo nem a lua.

No meio da dissolvência aparecem dois nomes, dois bonequinhos e dois menus.

**No celular é pior:** o vídeo deitado (16:9) numa tela em pé mostra só a faixa central, uns 330 dos 1280 px, e o nome gigante do vídeo some em cima do nome real pequeno. Ajustar `object-position` não resolve.

### Próximos passos

1. **Refazer o final do vídeo (Matheus, na ferramenta que gerou o vídeo):**
   - O último quadro tem que ser igual aos prints da pasta `C:\Users\matheus.lopes\Documents\abertura-prints\` (fora do repositório, só nesta máquina), com os **últimos ~0,9 s parados** nele. A emenda acontece nos últimos 12% do vídeo.
   - Prints disponíveis: `desktop-1280x720@1.5x.png` (1920×1080), `celular-390x844@3x.png` (1170×2532) e `celular-9x16-1080x1920.png`.
   - Exportar em 1920×1080 (ou mais) para o desktop e **1080×1920 em pé para o celular**. Pegar o arquivo direto da ferramenta; WhatsApp e prévia do Drive recomprimem.
   - O vídeo em pé vira `imagens/novo/abertura-celular.mp4`. **Esse arquivo ainda não existe e o código ainda não o usa.**
2. **Claude, quando os arquivos chegarem:** ligar o vídeo do celular (escolha pela largura real da tela, contando zoom e tela retina); gerar de novo pôster e `abertura-final.jpg` (o quadro final de verdade); recomprimir (uma versão leve e uma nítida, com quadros-chave frequentes para a rolagem ficar macia, cuidando dos degradês escuros); refazer os prints da emenda.
3. **Testes que faltam:**
   - A emenda nos quatro horários (manhã, tarde, entardecer, noite), sem salto feio de cor.
   - O resto da viagem igual ao de antes (frase, os quatro projetos, Monte o seu, Eu) e o formulário enviando.
   - Rolar até o fim e voltar com a roda do mouse (só testei voltando pelo clique no "M."), checando que a abertura real não pisca na emenda.
   - Console limpo **no preview da Vercel** (a CSP lá é a de verdade).
   - Teste num celular de verdade, pelo link de preview.
4. Abrir o PR (descrição: o que mudou, como foi testado, o que fazer depois do merge, link do preview). **O merge é do Matheus.**
5. Pesar a carga: o vídeo de 1080p tem 5,6 MB (o pedido original falava em 1,7 MB). O vídeo carrega sem travar a primeira pintura, mas vale servir uma versão menor para telas pequenas e conexões lentas.

### Como testar localmente

O `python -m http.server` não serve: ele não atende pedidos de trecho (Range) e o vídeo trava no primeiro quadro.

```
cd C:\Users\matheus.lopes\Documents\portfolio
node C:\Users\matheus.lopes\Documents\abertura-prints\servidor-teste.js . 5391
```

Abra http://127.0.0.1:5391. Esse servidor aplica a mesma CSP do `vercel.json`. (O `servidor-teste.js` não está no repositório; se a máquina for outra, é um servidor estático de Node com suporte a `Range` e os cabeçalhos do `vercel.json`.)

No Chrome (F12): Ctrl+Shift+M para o celular (iPhone 12 Pro, 390×844; recarregue depois de trocar). Para ver outros horários, passe da emenda e clique na lua do menu. Para reduzir movimento: Ctrl+Shift+P, "rendering", marque `prefers-reduced-motion`. Para a reserva sem vídeo: aba Network, botão direito em `abertura.mp4`, "Block request URL" e recarregue.

### Pendências fora do repositório (só nesta máquina)

- `imagens/novo/abertura-antiga.mp4`: cópia do vídeo de 1280×720. Não está no git; pode ser apagado quando quiser.
- `C:\Users\matheus.lopes\Documents\abertura-prints\`: os prints do final e o `servidor-teste.js`.

### Decisões e observações

- O Claude não faz merge nem push forçado (regra do projeto).
- Os commits desta branch **não** têm a linha `Co-Authored-By`, por pedido do `CLAUDE.md`.
- O vídeo é um `<video>` criado pelo JavaScript e não fica no HTML. Sem JavaScript ou com reduzir movimento ele nunca existe, então nada é baixado.
- Se o enquadramento no celular não funcionar na prática, a ordem do pedido é parar e mostrar o problema com print antes de inventar outra solução. Foi o que aconteceu (veja "Problema aberto"). As saídas discutidas foram: (1) refazer o final do vídeo com os prints reais e uma versão em pé para o celular (a escolhida); (2) manter a dissolvência no desktop e sem vídeo no celular; (3) terminar o vídeo antes, com um zoom.
