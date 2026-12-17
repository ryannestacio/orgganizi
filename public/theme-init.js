// Aplica o tema escuro/claro imediatamente antes do React carregar para evitar flash branco,
// permitindo uma Content-Security-Policy (CSP) estrita sem precisar de 'unsafe-inline' em script-src.
(function () {
  try {
    var saved = localStorage.getItem('orgganizi_theme_preference');
    var systemDark =
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme =
      saved === 'dark' || saved === 'light'
        ? saved
        : systemDark
        ? 'dark'
        : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  } catch (e) {
    // ignora caso localStorage esteja bloqueado
  }
})();
