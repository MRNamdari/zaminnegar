(() => {
  const preferenceKey = 'theme-preference';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const applyTheme = () => {
    const preference = localStorage.getItem(preferenceKey);
    const theme =
      preference === 'dark' || preference === 'light'
        ? preference
        : systemTheme.matches
          ? 'dark'
          : 'light';

    document.documentElement.setAttribute('data-theme', theme);
  };

  applyTheme();
  systemTheme.addEventListener('change', () => {
    const preference = localStorage.getItem(preferenceKey);
    if (preference !== 'dark' && preference !== 'light') {
      applyTheme();
    }
  });
})();
