/* ============================================
   Monitoramento de erros (Sentry)
   Carregado ANTES do script loader do Sentry (ver index.html).
   O loader chama window.sentryOnLoad assim que o SDK é baixado.

   Privacidade:
   - sendDefaultPii desligado (sem cookies, headers de usuário)
   - nenhum Sentry.setUser()
   - Session Replay e tracing desligados (loader + taxas em 0)
   - breadcrumbs de console/clique/digitação descartados
   - query string de requisições removida
   - e-mails em mensagens de erro são mascarados
   - IP: o Sentry infere o IP no servidor; mantenha ativo
     "Prevent Storing of IP Addresses" (Settings > Security & Privacy)
   ============================================ */

(function () {
  var host = window.location.hostname;
  var isLocal = host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:';

  var EMAIL_RE = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;

  function maskEmails(text) {
    return typeof text === 'string' ? text.replace(EMAIL_RE, '[email]') : text;
  }

  function stripQuery(url) {
    return typeof url === 'string' ? url.split('?')[0].split('#')[0] : url;
  }

  window.sentryOnLoad = function () {
    Sentry.init({
      dsn: 'https://5e2a5845bce4380eb0045273fb2ee73e@o4512401866817536.ingest.us.sentry.io/4512522497490944',
      environment: isLocal ? 'development' : 'production',

      // Nunca enviar PII (cookies, dados de usuário).
      sendDefaultPii: false,

      // Sem gravação de tela nem tracing.
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: 0,
      tracesSampleRate: 0,

      beforeBreadcrumb: function (breadcrumb) {
        if (
          breadcrumb.category === 'console' ||
          breadcrumb.category === 'ui.click' ||
          breadcrumb.category === 'ui.input'
        ) {
          return null;
        }
        if ((breadcrumb.category === 'fetch' || breadcrumb.category === 'xhr') && breadcrumb.data) {
          breadcrumb.data.url = stripQuery(breadcrumb.data.url);
        }
        return breadcrumb;
      },

      beforeSend: function (event) {
        delete event.user;

        if (event.request) {
          delete event.request.cookies;
          delete event.request.query_string;
          delete event.request.data;
          event.request.url = stripQuery(event.request.url);
        }

        event.message = maskEmails(event.message);
        if (event.exception && event.exception.values) {
          event.exception.values.forEach(function (ex) {
            ex.value = maskEmails(ex.value);
          });
        }
        return event;
      }
    });
  };
})();