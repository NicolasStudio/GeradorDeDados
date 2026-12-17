// Carregado de forma síncrona no <head>, antes do CSS pintar a página,
// para evitar o "flash" de tema claro ao abrir no modo escuro.
(function () {
    var salvo = null;
    try { salvo = localStorage.getItem('theme'); } catch (e) { /* storage indisponível */ }
    var prefereEscuro = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var tema = salvo === 'dark' || salvo === 'light' ? salvo : (prefereEscuro ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', tema);
})();
