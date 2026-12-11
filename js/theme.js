const root = document.documentElement;
const savedTheme = localStorage.getItem('mizan-theme');
root.dataset.theme = savedTheme === 'dark' ? 'dark' : 'light';

function syncThemeButtons() {
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    const isDark = root.dataset.theme === 'dark';
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', isDark ? 'Activer le thème clair' : 'Activer le thème sombre');
    button.innerHTML = `<span aria-hidden="true">${isDark ? '☀' : '☾'}</span><span>${isDark ? 'Mode clair' : 'Mode sombre'}</span>`;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  syncThemeButtons();
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('mizan-theme', root.dataset.theme);
      syncThemeButtons();
    });
  });

  const menuToggle = document.querySelector('.mobile-menu-toggle');
  const header = menuToggle?.closest('header');
  const mobileMenu = document.getElementById('mobile-menu');
  if (!menuToggle || !header || !mobileMenu) return;

  const closeMenu = () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
    header.classList.remove('menu-open');
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Ouvrir le menu' : 'Fermer le menu');
    header.classList.toggle('menu-open', !isOpen);
  });

  mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
});
