# Plano de melhorias: animações do novo.html

Baseado na leitura de `novo.html`, `assets/css/novo.css`, `assets/js/novo.js` e `assets/js/novo-antes.js`.
Nada disso foi medido no navegador ainda: o item 6 começa justamente por medir.

## O que manter

- O motor próprio de rolagem (`novo.js`): leve, sem dependência, com controle total. Não trocar por GSAP ou Lenis.
- O clima por horário, a fonte variável, o bonequinho e as transições por `clip-path`.
- A versão parada para quem usa "reduzir movimento".

## Ordem sugerida

| # | Melhoria | Esforço | Impacto |
|---|----------|---------|---------|
| 1 | Movimento real dentro dos aparelhos | médio | muito alto |
| 6 | Medir e corrigir desempenho | baixo | alto (protege tudo) |
| 3 | Ritmo e orientação | baixo | alto |
| 2 | Mais poses do bonequinho | médio | alto |
| 5 | Troca suave de horário | baixo | médio |
| 4 | Interação com mouse e toque | médio | médio |
| 7 | Profundidade nos projetos | baixo | médio |

---

## 1. Movimento real dentro dos aparelhos

**Problema:** cada projeto é uma captura estática que rola dentro de uma moldura. O Convite Digital troca três imagens por opacidade.

**O que fazer:**
- Gravar vídeos curtos (3 a 5 s, em loop, sem som) do uso real de cada projeto. Exportar em webm e mp4.
- Trocar o `<img>` dentro de `.tela` e `.fone` por `<video muted loop playsinline preload="metadata">`.
- Tocar o vídeo só quando a cena estiver visível (`c.ver` em `desenhar()`), e pausar ao sair.
- No Convite, ligar o `currentTime` do vídeo ao progresso da cena (substitui `abrindo`/`aberto` em `DESENHO.convite`).
- Manter a imagem atual como `poster` e como reserva para "reduzir movimento".

**Arquivos:** `novo.html` (marcação), `novo.js` (`DESENHO.*`), `novo.css` (`.tela video`, `.fone video`).

**Cuidado:** vídeo pesa. Limitar cada um a algo em torno de 300 a 500 KB e não pré-carregar os que ainda não apareceram.

## 2. Mais poses para o bonequinho

**Problema:** é uma imagem só (`bonequinho.webp`), animada com squash e stretch.

**O que fazer:**
- Criar 3 ou 4 poses: acenando (abertura), apontando (projetos), surpreso (Gestão Wave), comemorando (envio do formulário).
- Guardar as poses num sprite ou em arquivos separados em `imagens/novo/`.
- Em `moverBoneco()`, trocar o `src` (ou a posição do sprite) conforme `atual`.
- Opcional, mais ambicioso: Rive, se quiser expressões e olhar que segue o mouse.

**Arquivos:** `novo.js` (`CENAS`, `moverBoneco`), `novo.css` (`.boneco img`), imagens novas.

## 3. Ritmo e orientação

**Problema:** 9,2 telas de rolagem no desktop e 11,4 no celular antes do contato. O menu tem 3 itens e não revela os 5 projetos.

**O que fazer:**
- Encurtar valores do objeto `TEMPO` em `novo.js` (testar uns 15 a 20% menos).
- Adicionar um indicador de progresso fixo: 7 bolinhas (uma por cena), clicáveis, que reaproveitam a lógica de pouso do menu.
- Considerar um item "Projetos" no menu que leve direto ao primeiro projeto (já existe) e um submenu ou as bolinhas para os demais.

**Arquivos:** `novo.html` (indicador), `novo.css`, `novo.js` (`TEMPO`, clique do menu).

## 4. Interação além da rolagem

**O que fazer:**
- Desktop: inclinar levemente os aparelhos seguindo o mouse (`pointermove`, `rotateX`/`rotateY` pequenos, somados ao que já existe em `DESENHO.*`).
- Botões "Abrir..." e "Enviar ideia" com leve atração ao cursor.
- Bonequinho virando a cabeça ou o corpo para o ponteiro (precisa da pose do item 2).
- Celular: `navigator.vibrate` curto ao tocar nos botões (onde houver suporte).
- Tudo desligado quando `prefers-reduced-motion` estiver ativo (já tratado pela classe `anima`).

## 5. Troca suave de horário

**Problema:** manhã, tarde, entardecer e noite trocam num corte seco.

**O que fazer:**
- Registrar as cores com `@property` (`--ceu`, `--tinta`, `--acento`, `--sol`) com `syntax: '<color>'`.
- Adicionar `transition` de cor em `body` e nos elementos que usam essas variáveis.
- Verificar o suporte do `@property` nos navegadores alvo antes de adotar; manter o corte seco como reserva.

**Arquivos:** `novo.css` (topo, bloco `:root` e `[data-hora]`).

## 6. Desempenho

**Suspeitas (a confirmar):**
- `clip-path` animado em camadas de tela cheia (círculo, persianas, envelope).
- `font-variation-settings` mudando em cada letra de "experiência" a cada quadro (`DESENHO.frase`), o que força novo layout.
- 7 fatias com a imagem do Gestão Wave clonada.

**O que fazer:**
1. Medir primeiro: Lighthouse e um trace de performance num celular intermediário de verdade.
2. Se a onda de letras pesar, reduzir o número de letras animadas ou animar só `wght`.
3. Avaliar CSS scroll-driven animations para os efeitos simples (revelação de títulos), que rodam fora da thread principal. Verificar o suporte antes.
4. Rever o uso de `will-change`: hoje só `.fatia` e `.boneco` têm.

## 7. Profundidade nos projetos

**Problema:** cada projeto é uma frase e um link.

**O que fazer:** adicionar 2 ou 3 etiquetas de tecnologia e uma linha de resultado em cada cena (ex.: "usado por uma igreja real"). Aproveitar a classe `.sobe` para entrar com a mesma animação do texto atual.

---

## Como aplicar

Seguindo o `CLAUDE.md`: edição maior pede branch nova a partir da `main` atualizada (ex.: `feat/novo-animacoes`). Vale fazer um item por vez, cada um num commit, para poder desfazer sem perder os outros.
