/* Roda antes da primeira pintura: liga o modo animado e o clima do horário.
   Sem JavaScript ou com "reduzir movimento", a página fica parada e completa.
   No modo animado a página nasce no clima da noite, igual ao fim do vídeo da abertura;
   o novo.js passa para o horário de verdade (horaReal) quando a cena da frase começa.
   data-video escolhe o vídeo da abertura (e seu pôster) pelo formato da janela: deitada ou em pé. */
(function () {
  var html = document.documentElement, h = new Date().getHours();
  html.dataset.hora = h >= 19 || h < 6 ? 'noite' : h >= 17 ? 'entardecer' : h >= 12 ? 'tarde' : 'manha';
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    html.classList.add('anima');
    html.dataset.horaReal = html.dataset.hora;
    html.dataset.hora = 'noite';
    html.dataset.video = window.innerWidth >= window.innerHeight ? 'deitado' : 'em-pe';
  }
})();
