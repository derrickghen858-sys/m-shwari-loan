// Redirect from the M-Shwari splash screen to the login page.
(() => {
  const goToLogin = () => {
    window.location.replace(new URL('login.html', window.location.href).href);
  };

  // Normal splash duration; fallback also handles browsers with delayed timers.
  window.setTimeout(goToLogin, 2500);
})();
