'use strict';

const workflow = (() => {
  let state = slidesEngine.read();
  let tab = 'all';
  let query = '';
  let limit = 12;
  let currentPage = 0;
  let activeTask = '';
  let running = false;
  let saveTimer;
  const examples = recentDecks.map((deck, index) => ({ ...deck, id: 'example-' + index }));
  const sampleTitles = [
    '回避型依恋：研究进展', '查理曼加冕｜800年圣诞日', '云南 7 日自由行深度攻略',
    '2025年度总结 & 转正申请 - 霍梓锋', '梅雨季节：初夏的烟雨挑战与生活应对指南',
    '小米2026春季发布会深度剖析与投资建议', 'Nano Banana Pro：图像模式幻灯片的工程实践与提示词架构',
  ];
  const library = () => [...state.decks, ...examples, ...sampleTitles.map((title, index) => ({ title, id: 'listing-' + index }))].filter((deck) => !(state.deletedDecks || []).includes(deck.id));
  const lookup = (id) => library().find((deck) => deck.id === id);

  function button(text, callback, className = 'workflow-button') {
    const control = node('button', className, text);
    control.type = 'button';
    control.addEventListener('click', callback);
    return control;
  }

  function replace(mutator) {
    const latest = slidesEngine.read();
    mutator(latest);
    try {
      slidesEngine.save(latest);
      state = latest;
      return true;
    } catch {
      notify('浏览器无法保存更改。请检查本地存储权限或可用空间。');
      return false;
    }
  }

  function notify(message) {
    const status = $('#workspace-status');
    status.textContent = message;
    status.hidden = !message;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => { status.hidden = true; }, 4300);
  }

  function snapshot() {
    return state;
  }

  function saveDraft() {
    clearTimeout(saveTimer);
    const draft = readComposerDraft();
    saveTimer = setTimeout(() => {
      saveTimer = null;
      replace((current) => { current.draft = draft; });
    }, 260);
  }

  function writeDraft() {
    clearTimeout(saveTimer);
    saveTimer = null;
    const draft = readComposerDraft();
    replace((current) => { current.draft = draft; });
  }

  function refresh() {
    renderSkills();
    homeBanners.refresh();
    renderUserNavigation();
  }

  function route(view = 'home', id = '') {
    const hash = view === 'home' ? '#home' : '#' + view + (id ? '/' + encodeURIComponent(id) : '');
    if (location.hash !== hash) history.pushState({}, '', hash);
    renderRoute();
  }

  function routeParams() {
    const raw = location.hash.substring(1);
    if (!raw && new URLSearchParams(location.search).get('view') === 'all') return ['all', ''];
    const [view, encoded = ''] = (raw || 'home').split('/');
    try { return [view, decodeURIComponent(encoded)]; } catch { return ['home', '']; }
  }

  function heading(title, end) {
    const bar = node('header', 'workflow-header');
    const home = button('幻灯片', () => route(), 'workflow-breadcrumb');
    bar.append(home, node('span', 'workflow-slash', '/'), node('h1', '', title));
    if (end) bar.append(end);
    return bar;
  }

  function cover(deck) {
    if (!deck.image && deck.pages?.length) deck = { ...deck, image: deck.pages[0] };
    if (deck.image) {
      const thumbnail = node('img', 'workflow-cover');
      thumbnail.src = /^(data:|assets\/|https?:)/.test(deck.image) ? deck.image : 'assets/' + deck.image;
      thumbnail.alt = deck.title;
      return thumbnail;
    }
    if (deck.slides?.length) {
      const preview = node('div', 'workflow-cover workflow-cover-slide');
      preview.append(slideView(deck, 0));
      return preview;
    }
    const preview = node('div', 'workflow-cover workflow-cover-unavailable', '未保存预览');
    if (deck.theme) setTheme(preview, deck.theme);
    return preview;
  }

  function isFavorite(deck) {
    return state.favorites.includes(deck.id);
  }

  function toggleFavorite(deck, onChange) {
    if (!replace((data) => {
      data.favorites = data.favorites.includes(deck.id)
        ? data.favorites.filter((id) => id !== deck.id) : [...data.favorites, deck.id];
    })) return;
    notify(isFavorite(deck) ? '已添加到收藏' : '已取消收藏');
    onChange?.();
  }

  function locateTask(deck) {
    if (deck.slides) route('task', deck.id);
    else if (deck.id === 'example-0') {
      route();
      startDraft('制作5页人工智能素养培训PPT');
    } else {
      route();
      startDraft(deck.title);
    }
  }

  function saveToProject(deck) {
    const body = node('div', 'workflow-actions');
    for (const project of state.projects) {
      body.append(button(project.title, () => {
        if (!replace((data) => { data.locations[deck.id] = project.id; })) return;
        $('#dialog').close();
        notify('已保存到 ' + project.title);
      }));
    }
    showDialog('保存到', body);
  }

  function showShare(deck) {
    const body = node('div', 'workflow-form');
    const input = node('input', 'dialog-search');
    input.readOnly = true;
    input.value = deck.slides
      ? location.href.split('#')[0] + '#task/' + encodeURIComponent(deck.id) : 'https://manus.im/app/slides?view=all';
    body.append(node('p', '', deck.slides ? '此链接仅能打开同一浏览器中已保存的本地演示。' : '在 Manus 中打开原站演示列表。'),
      input, button('复制链接', async () => {
        try {
          await navigator.clipboard.writeText(input.value);
          notify('链接已复制');
        } catch {
          input.select();
          notify('已选中链接');
        }
      }));
    showDialog('分享', body);
  }

  async function download(deck, format, control) {
    if (deck.sourceFileId && (!format || format === 'PowerPoint')) {
      try {
        const file = await slidesEngine.readFile(deck.sourceFileId);
        if (!file) throw Error('这份PPT的原文件未找到，请重新上传。');
        const url = URL.createObjectURL(file);
        const link = node('a');
        link.href = url;
        link.download = deck.sourceFileName || deck.title + '.pptx';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } catch (error) { notify(error.message || '下载失败，请重试。'); }
      return;
    }
    if (!deck.slides) {
      if (!deck.image) {
        notify('这条历史记录只保留了标题。');
        return;
      }
      const anchor = node('a');
      anchor.href = 'assets/' + deck.image;
      anchor.download = deck.title + '.webp';
      anchor.click();
      return;
    }
    if (control) control.disabled = true;
    try {
      await slidesEngine.download(deck, format);
      notify('下载已开始');
    } catch {
      notify('下载失败，请重试。');
    } finally {
      if (control) control.disabled = false;
    }
  }

  function actions(deck, trigger, onChange) {
    openOptions(trigger, [
      { title: '做同款', run: () => templateLibrary.remix(deck) },
      { title: '收藏到我的模板', run: () => templateLibrary.favoriteDeck(deck) },
      { title: '删除', run: () => {
        const body = node('div', 'workflow-form');
        body.append(node('p', '', '确定删除“' + deck.title + '”？'), button('删除PPT', () => {
          if (!replace((data) => {
            data.decks = data.decks.filter((item) => item.id !== deck.id);
            data.deletedDecks = [...new Set([...(data.deletedDecks || []), deck.id])];
            data.favorites = data.favorites.filter((id) => id !== deck.id);
            delete data.locations[deck.id];
          })) return;
          $('#dialog').close();
          renderUserNavigation();
          if (onChange) onChange();
          else route();
        }, 'workflow-button danger'));
        showDialog('删除PPT', body);
      } },
    ]);
  }

  function previewDeck(deck) {
    if (deck.slides?.length && !deck.pages?.length) {
      showPresentation(deck, 0);
      return;
    }
    const image = deck.image ? cover(deck).src : '';
    templateLibrary.preview({ ...deck, image }, { useLabel: '做同款', onUse: () => templateLibrary.remix(deck) });
  }

  async function importDeck(file, inspected) {
    const id = slidesEngine.createId();
    await slidesEngine.storeFile(id, file);
    const deck = {
      ...inspected, id, sourceFileId: id, sourceFileName: file.name, format: 'PowerPoint',
      date: new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(new Date()),
    };
    if (!replace((data) => { data.decks.unshift(deck); })) {
      await slidesEngine.removeFile(id);
      throw Error('PPT未能保存，请检查浏览器存储空间。');
    }
    renderUserNavigation();
    return deck;
  }

  function listCard(deck, onChange) {
    const card = node('article', 'workspace-card');
    const open = button('', () => openDeck(deck), 'workspace-card-open');
    open.append(cover(deck), node('strong', '', deck.title));
    const menu = button('⋯', () => actions(deck, menu, onChange), 'workspace-card-more');
    menu.setAttribute('aria-label', deck.title + '的更多操作');
    card.append(open, menu);
    if (isFavorite(deck)) card.append(node('span', 'workspace-card-star', '★'));
    return card;
  }

  function renderCollection(container, projectId) {
    const content = node('div', 'workflow-content');
    const tools = node('div', 'collection-tools');
    const controls = node('div', 'collection-tabs');
    const search = node('input', 'dialog-search collection-search');
    search.type = 'search';
    search.placeholder = '搜索幻灯片';
    search.setAttribute('aria-label', '搜索幻灯片');
    search.value = query;
    const grid = node('div', 'collection-grid');
    const load = button('加载更多', () => { limit += 12; populate(); });
    function populate() {
      const term = query.trim().toLocaleLowerCase();
      const matches = library().filter((deck) => (
        (!projectId || (state.locations[deck.id] || deck.projectId) === projectId) &&
        (tab !== 'favorite' || isFavorite(deck)) && deck.title.toLocaleLowerCase().includes(term)
      ));
      grid.replaceChildren(...matches.slice(0, limit).map((deck) => listCard(deck, populate)));
      if (!matches.length) grid.append(node('p', 'workflow-empty', term ? '未找到相关幻灯片' : '暂无幻灯片'));
      load.hidden = matches.length <= limit;
      for (const item of controls.children) item.setAttribute('aria-pressed', String(item.dataset.filter === tab));
    }

    for (const [key, name] of [['all', '全部'], ['favorite', '收藏']]) {
      const choice = button(name, () => { tab = key; limit = 12; populate(); });
      choice.dataset.filter = key;
      controls.append(choice);
    }
    search.addEventListener('input', () => { query = search.value; limit = 12; populate(); });
    tools.append(controls, search);
    if (projectId) tools.append(button('新建幻灯片', () => { route(); chooseProject(projectId); startDraft(); }));
    content.append(tools, grid, load);
    container.append(content);
    populate();
  }

  function setTheme(element, theme) {
    element.style.setProperty('--slide-bg', '#' + theme.background);
    element.style.setProperty('--slide-fg', '#' + theme.foreground);
    element.style.setProperty('--slide-accent', '#' + theme.accent);
    element.style.setProperty('--slide-font', JSON.stringify(theme.font) + ', sans-serif');
  }

  function slideView(deck, index) {
    const slide = deck.slides[index];
    const panel = node('article', 'slide-sheet');
    setTheme(panel, deck.theme);
    const points = node('ul');
    points.append(...slide.points.map((point) => node('li', '', point)));
    panel.append(node('small', '', String(index + 1).padStart(2, '0')), node('h2', '', slide.title), points);
    return panel;
  }

  function renderTask(container, deck) {
    const actionsBar = node('div', 'workflow-actions');
    const exportButton = button('下载', () => openOptions(exportButton,
      ['PowerPoint', 'HTML', '图片'].map((name) => ({ title: name, run: () => download(deck, name, exportButton) }))
    ), 'workflow-button primary');
    const more = button('⋯', () => actions(deck, more, renderRoute));
    more.setAttribute('aria-label', '更多操作');
    actionsBar.append(more, exportButton);
    container.append(heading(deck.title, actionsBar));

    const workspace = node('div', 'task-layout');
    const list = node('div', 'slide-strip');
    const stage = node('div', 'slide-stage');
    const toolbar = node('div', 'slide-toolbar');
    const back = button('上一页', () => showSlide(currentPage - 1));
    const next = button('下一页', () => showSlide(currentPage + 1));
    const pageNumber = node('span', 'slide-counter');
    const edit = button('编辑', () => openSlideEditor(deck, currentPage));
    const play = button('演示', () => showPresentation(deck, currentPage));
    toolbar.append(back, pageNumber, next, edit, play);
    const view = node('div', 'slide-stage-body');
    stage.append(toolbar, view);
    const summary = node('p', 'task-summary', deck.prompt);
    const meta = node('p', 'task-meta', [deck.format, deck.template, state.projects.find((project) => project.id === deck.projectId)?.title].filter(Boolean).join(' · '));
    const stripButtons = deck.slides.map((slide, index) => {
      const item = button('', () => showSlide(index), 'slide-strip-item');
      item.setAttribute('aria-label', '第 ' + (index + 1) + ' 页 ' + slide.title);
      item.append(slideView(deck, index));
      return item;
    });
    list.append(meta, summary, ...stripButtons);
    function showSlide(index) {
      currentPage = Math.max(0, Math.min(index, deck.slides.length - 1));
      view.replaceChildren(slideView(deck, currentPage));
      pageNumber.textContent = (currentPage + 1) + ' / ' + deck.slides.length;
      back.disabled = currentPage === 0;
      next.disabled = currentPage === deck.slides.length - 1;
      stripButtons.forEach((item, i) => item.setAttribute('aria-current', String(i === currentPage)));
    }
    showSlide(currentPage);
    workspace.append(list, stage);
    container.append(workspace);
  }

  function openSlideEditor(deck, index) {
    const current = deck.slides[index];
    const form = node('form', 'workflow-form');
    const title = node('input', 'dialog-search');
    const points = node('textarea', 'dialog-search');
    title.value = current.title;
    title.required = true;
    title.maxLength = 160;
    title.setAttribute('aria-label', '幻灯片标题');
    points.setAttribute('aria-label', '幻灯片正文');
    points.placeholder = '每行一条';
    points.value = current.points.join('\n');
    points.rows = 6;
    const save = node('button', 'workflow-button primary', '保存修改');
    save.type = 'submit';
    form.append(node('label', '', '标题'), title, node('label', '', '正文'), points, save);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!title.value.trim()) return;
      if (!replace((data) => {
        const record = data.decks.find((item) => item.id === deck.id);
        if (record) record.slides[index] = { title: title.value.trim(), points: points.value.split('\n').map((line) => line.trim()).filter(Boolean) };
      })) return;
      $('#dialog').close();
      renderRoute();
      notify('已保存修改');
    });
    showDialog('编辑第 ' + (index + 1) + ' 页', form);
    title.focus();
  }

  function showPresentation(deck, index) {
    const body = node('div', 'presentation-body');
    const stage = node('div');
    const bar = node('div', 'slide-toolbar');
    const previous = button('上一页', () => update(index - 1));
    const next = button('下一页', () => update(index + 1));
    const counter = node('span');
    function update(page) {
      index = Math.max(0, Math.min(page, deck.slides.length - 1));
      stage.replaceChildren(slideView(deck, index));
      counter.textContent = (index + 1) + ' / ' + deck.slides.length;
      previous.disabled = index === 0;
      next.disabled = index === deck.slides.length - 1;
    }
    bar.append(previous, counter, next);
    body.append(stage, bar);
    const keys = (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); update(index - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); update(index + 1); }
    };
    body.addEventListener('keydown', keys);
    showDialog(deck.title, body);
    $('#dialog').classList.add('wide-dialog');
    update(index);
    bar.tabIndex = 0;
    bar.focus();
  }

  function openDeck(deck) {
    if (deck.slides) {
      route('task', deck.id);
      return;
    }
    const body = node('div', 'presentation-body');
    body.append(cover(deck), node('p', '', deck.image ? '本地历史记录已保存封面。' : '本地历史记录已保存标题。'));
    const bar = node('div', 'workflow-actions');
    if (deck.image) bar.append(button('下载封面', () => download(deck)));
    bar.append(button(isFavorite(deck) ? '取消收藏' : '添加到收藏', () => toggleFavorite(deck, () => {
      openDeck(lookup(deck.id));
      if (routeParams()[0] === 'all') renderRoute();
    })));
    body.append(bar);
    showDialog(deck.title, body);
    $('#dialog').classList.add('wide-dialog');
  }

  function renderRoute() {
    let [view, id] = routeParams();
    const pane = $('#activity');
    const project = view === 'project' ? state.projects.find((item) => item.id === id) : null;
    const deck = view === 'task' ? lookup(id) : null;
    if ((view === 'project' && !project) || (view === 'task' && !deck?.slides)) view = 'missing';
    const onHome = view === 'home';
    for (const item of document.querySelectorAll('.sidebar-rail [aria-current]')) item.removeAttribute('aria-current');
    $('.sidebar-rail [data-action="ppt"]').setAttribute('aria-current', 'page');
    $('#scroll-viewport').hidden = !onHome;
    $('.composer-dock').hidden = !onHome;
    pane.hidden = onHome;
    $('#main').classList.toggle('workflow-open', !onHome);
    if (onHome) return;
    pane.replaceChildren();
    if (view === 'all' || view === 'project') {
      pane.append(heading(project?.title || '我的幻灯片'));
      renderCollection(pane, project?.id);
    } else if (view === 'task') {
      if (activeTask !== id) currentPage = 0;
      activeTask = id;
      renderTask(pane, deck);
    } else if (view === 'generating') {
      const page = node('div', 'workflow-content workflow-progress');
      page.append(node('p', '', '正在整理演示大纲和参考材料…'), node('progress'));
      pane.append(heading('正在生成幻灯片'), page);
      if (!running) page.replaceChildren(node('p', '', '本地生成已结束，请返回幻灯片首页。'));
    } else {
      pane.append(heading('我的幻灯片'), node('p', 'workflow-empty', '当前浏览器未找到这份演示。'));
    }
  }

  async function generate(draft, files) {
    if (running) return;
    running = true;
    route('generating');
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const documents = files.filter((file) => /\.(txt|md|csv|tsv)$/i.test(file.name));
      const texts = await Promise.all(documents.map((file) => file.slice(0, 20000).text()));
      const result = slidesEngine.makeSlides(draft.prompt, texts.join('\n'));
      const deck = {
        ...result, id: slidesEngine.createId(), prompt: draft.prompt, format: draft.format,
        template: draft.template?.title || '', theme: draft.template?.theme || slidesEngine.officialTheme(0),
        projectId: draft.projectId, model: draft.model, runtime: draft.runtime, skill: draft.skill || '',
        files: files.map(({ name }) => name), connectors: draft.connectors || [],
        date: new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(new Date()),
      };
      clearTimeout(saveTimer);
      saveTimer = null;
      if (!replace((data) => { data.decks.unshift(deck); data.draft = { ...draft, prompt: '', template: null, skill: '' }; })) {
        route();
        return;
      }
      clearComposerAfterSubmit();
      refresh();
      if (routeParams()[0] === 'generating') {
        history.replaceState({}, '', '#task/' + deck.id);
        renderRoute();
      } else {
        notify('幻灯片已生成，可在我的幻灯片中查看。');
      }
    } catch {
      route();
      notify('生成失败，请检查附件后重试。');
    } finally {
      running = false;
    }
  }

  function selectTemplateFile() {
    templateLibrary.upload();
  }

  function storeTemplate(template) {
    const saved = replace((data) => { data.templates.unshift(template); });
    if (saved) homeBanners.refresh();
    return saved;
  }

  function templateOptions(template, trigger) {
    const rename = () => nameForm('重命名模板', '模板名称', template.title, (title) => {
      if (!replace((data) => {
        const target = data.templates.find((item) => item.id === template.id);
        if (target) target.title = title;
      })) return false;
      if (selectedTemplate?.id === template.id) chooseTemplate({ ...template, title }, false);
      renderTemplates();
      return true;
    });
    const remove = () => {
      const body = node('div', 'workflow-form');
      body.append(node('p', '', '确定删除“' + template.title + '”？'), button('删除模板', () => {
        if (!replace((data) => { data.templates = data.templates.filter((item) => item.id !== template.id); })) return;
        if (selectedTemplate?.id === template.id) chooseTemplate(null, false);
        $('#dialog').close();
        renderTemplates();
        homeBanners.refresh();
      }, 'workflow-button danger'));
      showDialog('删除模板', body);
    };
    openOptions(trigger, [{ title: '预览', run: () => templateLibrary.preview(template) }, { title: '重命名', run: rename }, { title: '删除', run: remove }]);
  }

  function nameForm(headingText, placeholder, defaultName, submitAction) {
    const form = node('form', 'workflow-form');
    const input = node('input', 'dialog-search');
    input.placeholder = placeholder;
    input.setAttribute('aria-label', placeholder);
    input.required = true;
    input.maxLength = 120;
    input.value = defaultName;
    const submit = node('button', 'workflow-button primary', '保存');
    submit.type = 'submit';
    form.append(input, submit);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (input.value.trim() && submitAction(input.value.trim())) $('#dialog').close();
    });
    showDialog(headingText, form);
    input.focus();
    input.select();
  }

  function createProject() {
    nameForm('新项目', '项目名称', '', (title) => {
      const project = { id: slidesEngine.createId(), title };
      if (!replace((data) => { data.projects.push(project); })) return false;
      refresh();
      chooseProject(project.id);
      return true;
    });
  }

  function setConnector(name, selected) {
    return replace((data) => {
      data.connectors = selected ? [...new Set([...data.connectors, name])] : data.connectors.filter((item) => item !== name);
    });
  }

  function beginCountdown() {
    const saved = state.offerStart;
    try {
      if (!localStorage.getItem(storageKey)) slidesEngine.save(state);
    } catch { /* The countdown can run within this page when storage is unavailable. */ }
    const timer = $('.timer');
    const digits = timer.querySelectorAll('b');
    function tick() {
      const seconds = Math.max(0, (26 * 3600 + 3 * 60 + 37) - Math.max(0, Math.floor((Date.now() - saved) / 1000)));
      const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
      time.forEach((value, i) => { digits[i].textContent = String(value).padStart(2, '0'); });
      timer.setAttribute('aria-label', time[0] + '小时' + time[1] + '分' + time[2] + '秒');
    }
    tick();
    setInterval(tick, 1000);
  }

  function start() {
    renderRoute();
    addEventListener('popstate', renderRoute);
    addEventListener('hashchange', renderRoute);
    addEventListener('pagehide', () => { if (saveTimer) writeDraft(); });
    addEventListener('storage', () => {
      state = slidesEngine.read();
      refresh();
      if (routeParams()[0] === 'all') renderRoute();
    });
    beginCountdown();
  }

  return {
    actions, button, createProject, cover, download, generate, importDeck, isFavorite, library, listCard, lookup, notify, openDeck, previewDeck, refresh,
    renderRoute, route, routeParams, saveDraft, selectTemplateFile, setConnector, setTheme, snapshot, start, storeTemplate, templateOptions,
  };
})();
