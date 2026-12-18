(function () {
  'use strict';
  if (parent === window) return;
  document.documentElement.classList.add('embedded-demo');
  const website = location.pathname.includes('/website/');
  if (website) {
    document.documentElement.dataset.embeddedPage = location.pathname.split('/').pop().replace('.html', '');
    window.demoScopeToast = (text) => window.showToast?.(text);
    const localPages = new Set(['index.html', 'fullstack-cloud.html', 'cloud-apps-manage.html', 'cloud-upgrade.html']);
    const nativeOpen = window.open.bind(window);
    window.open = function (url, ...args) {
      const target = new URL(url, location.href);
      if (target.origin === location.origin && localPages.has(target.pathname.split('/').pop())) {
        location.href = target.href;
        return window;
      }
      return nativeOpen(url, ...args);
    };
    if (!location.pathname.endsWith('/index.html')) {
      const toolbar = document.createElement('nav');
      toolbar.className = 'embedded-module-toolbar';
      toolbar.setAttribute('aria-label', '网站专区导航');
      const back = document.createElement('a');
      back.href = 'index.html?embedded=1#website';
      back.textContent = '‹ 返回网站专区';
      toolbar.appendChild(back);
      document.body.appendChild(toolbar);
    }
  }
  function navigate(mode) {
    parent.postMessage({ type: 'lingxi:navigate', mode }, location.origin);
  }
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action="home"], [data-nav="网站"], #navHome, #navWebsite');
    if (!button) return;
    event.preventDefault(); event.stopImmediatePropagation();
    navigate(button.matches('[data-nav="网站"], #navWebsite') ? 'site' : 'home');
  }, true);
  if (website) document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const target = new URL(link.href, location.href);
    if (target.origin === location.origin && target.pathname.endsWith('/index.html')) {
      event.preventDefault();
      // Return to the website landing page inside this frame.
      location.href = 'index.html?embedded=1#website';
    }
  });
})();
