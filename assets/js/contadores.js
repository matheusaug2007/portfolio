// Umami e Cloudflare (contagem de visitas) do portfólio novo.
// Mesmo código que o content.js usa no antigo: não conta quando o site está dentro da prévia do painel.
(function () {
  if (window.parent !== window) return;
  const umami = document.createElement('script');
  umami.defer = true;
  umami.src = 'https://cloud.umami.is/script.js';
  umami.setAttribute('data-website-id', 'c42e7a1d-dd2d-402f-b242-e48a7255a04f');
  document.head.appendChild(umami);

  const beacon = document.createElement('script');
  beacon.type = 'module';
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.setAttribute('data-cf-beacon', '{"token": "7608e650b709424786162cbe5b64b6dc"}');
  document.head.appendChild(beacon);
})();
