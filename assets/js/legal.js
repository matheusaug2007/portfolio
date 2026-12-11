// Páginas de Privacidade, Termos e 404: aplica o tema salvo e monta o e-mail no navegador
// (evita coleta por robôs de spam). Arquivo externo por causa da CSP (sem script inline).
try {
  if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark-theme');
} catch (e) { /* sem storage: fica no tema claro */ }

document.querySelectorAll('[data-u][data-d]').forEach(function (a) {
  var email = a.dataset.u + '@' + a.dataset.d;
  a.href = 'mailto:' + email;
  if (a.hasAttribute('data-mostrar')) a.textContent = email;
});
