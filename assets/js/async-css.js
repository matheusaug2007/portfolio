// Aplica folhas de estilo carregadas de forma assíncrona (rel="preload"
// as="style" + data-async-css no index.html), sem bloquear a primeira pintura.
//
// Antes isso era feito com onload inline no <link>, mas a CSP do site
// (script-src 'self', sem 'unsafe-inline') bloqueia handlers inline, então o
// rel nunca virava "stylesheet" e fontes/ícones nunca eram aplicados.
// Este script externo é permitido pela CSP e faz a mesma troca.
(function () {
  var links = document.querySelectorAll('link[data-async-css]');
  links.forEach(function (link) {
    link.removeAttribute('data-async-css');
    link.removeAttribute('as');
    link.rel = 'stylesheet';
  });
})();
