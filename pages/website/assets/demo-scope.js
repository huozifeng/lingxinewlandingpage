/**
 * 各 Demo 页内导航不跳到其他 .html 原型，仅保留返回 demos.html
 */
(function () {
  const currentFile = () => (location.pathname.split('/').pop() || '').split('?')[0];

  let toastTimer;
  function toast(msg) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg);
      return;
    }
    let el = document.getElementById('demoScopeToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'demoScopeToast';
      el.style.cssText =
        'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:8px 16px;border-radius:8px;background:#1f1f1f;color:#fff;font-size:13px;opacity:0;pointer-events:none;transition:opacity .18s;z-index:9999';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.opacity = '0'; }, 2200);
  }
  window.demoScopeToast = toast;

  function targetHtmlFile(href) {
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) return null;
    try {
      const u = new URL(href, location.href);
      if (u.origin !== location.origin) return null;
      const name = u.pathname.split('/').pop();
      return name && name.endsWith('.html') ? name.split('?')[0] : null;
    } catch {
      return null;
    }
  }

  function isCrossDemo(href) {
    const t = targetHtmlFile(href);
    if (!t) return false;
    if (t === 'demos.html') return false;
    return t !== currentFile();
  }

  document.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest('a[href]');
      if (!a || a.dataset.demoAllow === 'true') return;
      const href = a.getAttribute('href');
      if (!isCrossDemo(href)) return;
      e.preventDefault();
      e.stopPropagation();
      const label = (a.getAttribute('title') || a.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 28);
      toast(label ? `本 Demo 内展示：${label}` : '本 Demo 内展示该入口，不跳转其他原型');
    },
    true
  );

  const nativeOpen = window.open.bind(window);
  window.open = function (url, ...args) {
    if (typeof url === 'string' && isCrossDemo(url)) {
      toast('本 Demo 内展示该能力，不打开其他原型页');
      return null;
    }
    return nativeOpen(url, ...args);
  };
})();