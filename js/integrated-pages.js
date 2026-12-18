/* Unified navigation, retaining the homepagenew shell and each landing page's state. */
(function () {
  'use strict';
  const ui = window.HomepageUI;
  if (!ui) return;
  const main = document.querySelector('.main');
  const host = document.createElement('section');
  host.id = 'integrated-pages';
  host.hidden = true;
  host.setAttribute('aria-label', '创作专区');
  main.appendChild(host);
  const pages = {
    ppt: { title: 'PPT 创作专区', src: 'pages/ppt/index.html?embedded=1' },
    site: { title: '网站开发专区', src: 'pages/website/index.html?embedded=1#website' }
  };
  const frames = new Map();
  let activeMode = 'home';
  function updateHash(mode) {
    const hash = mode === 'site' ? '#website' : '#' + mode;
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
  function show(mode, updateLocation = true) {
    activeMode = mode;
    const page = pages[mode];
    host.hidden = !page;
    main.classList.toggle('integrated-mode', !!page);
    for (const [id, frame] of frames) frame.hidden = id !== mode;
    if (page && !frames.has(mode)) {
      const frame = document.createElement('iframe');
      frame.title = page.title;
      frame.dataset.page = mode;
      frame.src = page.src;
      frame.setAttribute('allow', 'clipboard-write');
      host.appendChild(frame);
      frames.set(mode, frame);
    }
    if (updateLocation) updateHash(mode);
    document.title = page ? 'WPS 灵犀 · ' + (mode === 'ppt' ? 'PPT' : '网站') : 'WPS 灵犀 · 首页';
  }
  const setMode = ui.setMode;
  ui.setMode = function (mode) {
    setMode.call(ui, mode);
    show(mode);
  };
  const onView = ui.onView;
  ui.onView = function (view, session) {
    onView.call(ui, view, session);
    if (view !== 'home') {
      host.hidden = true;
      main.classList.remove('integrated-mode');
      updateHash(view === 'docspace' ? 'docs' : 'chat');
    } else show(ui.getMode());
  };
  function navigate(mode) {
    const button = document.querySelector('[data-nav="' + mode + '"]');
    if (button) button.click();
  }
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || ![...frames.values()].some(frame => frame.contentWindow === event.source)) return;
    if (event.data?.type === 'lingxi:navigate' && ['home', 'ppt', 'site'].includes(event.data.mode)) navigate(event.data.mode);
  });
  window.addEventListener('hashchange', () => {
    const mode = ({ '#ppt': 'ppt', '#website': 'site', '#home': 'home' })[location.hash];
    if (mode && mode !== activeMode) navigate(mode);
  });
  const initialMode = ({ '#ppt': 'ppt', '#website': 'site' })[location.hash];
  if (initialMode) navigate(initialMode);
})();
