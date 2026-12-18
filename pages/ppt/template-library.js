'use strict';

const templateLibrary = (() => {
  let initialized = false;
  let category = '全部';
  let style = '全部';
  let color = '全部';
  let query = '';
  const animations = new Set();
  const categories = ['全部', '总结汇报', '教育培训', '营销推广', '高校专区', '企业宣讲', '产品发布', '人资行政', '商业计划', '医疗健康', '党政民生', '调研分析'];
  const styles = ['全部', '简约风', '商务风', '中国风', '科技风', '可爱卡通', '小清新', '党政风'];
  const colors = ['全部', '蓝色', '绿色', '红色', '黄色', '紫色', '粉色', '棕色', '黑色', '白色'];

  function filterMenu(trigger, values, current, select) {
    openOptions(trigger, values.map((title) => ({
      title, selected: title === current, role: 'menuitemradio',
      run: () => { select(title); render(); },
    })));
  }

  function init() {
    if (initialized) return;
    initialized = true;
    $('#template-category').addEventListener('click', () => filterMenu($('#template-category'), categories, category, (value) => { category = value; tab = 'official'; }));
    $('#template-style').addEventListener('click', () => filterMenu($('#template-style'), styles, style, (value) => { style = value; }));
    $('#template-color').addEventListener('click', () => filterMenu($('#template-color'), colors, color, (value) => { color = value; }));
    $('#template-search').addEventListener('input', (event) => { query = event.target.value.trim(); render(); });
    $('#dialog').addEventListener('close', () => $('#dialog').classList.remove('template-preview-dialog', 'template-upload-dialog'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopAnimations(); });
  }

  function stopAnimations() {
    animations.forEach(clearInterval);
    animations.clear();
  }

  function pagesOf(template) {
    return template.pages?.length ? template.pages : [template.image].filter(Boolean);
  }

  function use(template) {
    chooseTemplate(template);
    render();
  }

  function renderCard(template, personal) {
    const card = node('div', 'template-slot library-template-slot');
    const control = workflow.button('', () => use(template), 'template-card');
    control.setAttribute('aria-label', '使用模板 ' + template.title);
    control.setAttribute('aria-pressed', String(selectedTemplate?.id === template.id));
    const cover = node('span', 'template-image');
    const pages = pagesOf(template);
    const image = node('img');
    image.src = pages[0] || '';
    image.alt = '';
    image.loading = 'lazy';
    if (pages.length) cover.append(image);
    else {
      workflow.setTheme(cover, template.theme);
      cover.append(node('span', 'template-swatch', 'Aa'));
    }
    const progress = node('span', 'template-progress');
    progress.setAttribute('aria-hidden', 'true');
    const count = Math.min(pages.length, 30);
    for (let i = 0; i < count; i++) progress.append(node('span'));
    cover.append(progress);
    control.append(cover, node('span', 'template-name', template.title));
    card.append(control);
    let timer;
    let page = 0;
    const stop = () => {
      clearInterval(timer);
      animations.delete(timer);
      page = 0;
      if (pages.length) image.src = pages[0];
      for (const segment of progress.children) segment.classList.remove('active');
    };
    const start = () => {
      if (pages.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches || timer && animations.has(timer)) return;
      progress.children[0]?.classList.add('active');
      timer = setInterval(() => {
        page = (page + 1) % pages.length;
        image.src = pages[page];
        for (const [index, segment] of Array.from(progress.children).entries()) segment.classList.toggle('active', index === Math.floor(page * count / pages.length));
      }, 1000);
      animations.add(timer);
    };
    card.addEventListener('pointerenter', start);
    card.addEventListener('pointerleave', stop);
    card.addEventListener('focusin', start);
    card.addEventListener('focusout', (event) => { if (!card.contains(event.relatedTarget)) stop(); });
    const more = workflow.button('⋯', () => {
      if (personal) workflow.templateOptions(template, more);
      else openOptions(more, [
        { title: '预览', run: () => preview(template) },
        { title: '收藏到我的模板', run: () => favorite(template, template.id) },
      ]);
    }, 'workspace-card-more template-more' + (personal ? '' : ' official-template-more'));
    more.setAttribute('aria-label', template.title + '的更多操作');
    more.setAttribute('aria-haspopup', 'menu');
    more.setAttribute('aria-expanded', 'false');
    card.append(more);
    more.addEventListener('pointerenter', stop);
    return card;
  }

  function render() {
    init();
    stopAnimations();
    const personal = tab === 'personal';
    const decks = tab === 'decks';
    const official = tab === 'official';
    for (const item of document.querySelectorAll('[data-tab]')) item.setAttribute('aria-selected', String(item.dataset.tab === tab));
    templateGrid.setAttribute('aria-labelledby', tab === 'decks' ? 'decks-tab' : personal ? 'personal-tab' : 'official-tab');
    $('#template-category').hidden = !official;
    $('#template-style').hidden = !official;
    $('#template-color').hidden = !official;
    $('#template-category').firstChild.textContent = category === '全部' ? '场景 ' : category + ' ';
    $('#template-style').firstChild.textContent = style === '全部' ? '风格 ' : style + ' ';
    $('#template-color').firstChild.textContent = color === '全部' ? '颜色 ' : color + ' ';
    if (decks) {
      const available = workflow.library().filter((deck) => deck.image || deck.pages?.length || deck.slides?.length);
      if (!available.length && !query) { templateGrid.replaceChildren(coldStart('decks')); return; }
      const matches = available.filter((deck) => deck.title.toLowerCase().includes(query.toLowerCase()));
      const uploadCard = uploadEntry('decks');
      templateGrid.replaceChildren(uploadCard, ...matches.map((deck) => workflow.listCard(deck, render)));
      if (!matches.length) templateGrid.append(node('p', 'template-empty', query ? '没有找到匹配的 PPT' : '暂无 PPT'));
      return;
    }
    const templates = personal ? workflow.snapshot().templates : lingxiTemplates;
    if (personal && !templates.length && !query) { templateGrid.replaceChildren(coldStart()); return; }
    const matches = templates.filter((template) => template.title.toLowerCase().includes(query.toLowerCase()) &&
      (personal || ((category === '全部' || template.category === category) &&
       (style === '全部' || template.style === style) && (color === '全部' || template.color === color))));
    const uploadCard = uploadEntry();
    templateGrid.replaceChildren(uploadCard, ...matches.map((template) => renderCard(template, personal)));
    if (!matches.length) templateGrid.append(node('p', 'template-empty', query ? '没有找到匹配的模板' : personal ? '上传一份 PPT，创建你的专属模板' : '没有符合筛选条件的模板'));
  }

  function coldStart(kind = 'template') {
    const isDeck = kind === 'decks';
    const panel = node('section', 'library-cold-start' + (isDeck ? ' library-cold-start--ppt' : ''));
    panel.setAttribute('aria-label', isDeck ? '上传第一份代表作PPT' : '创建第一个专属模板');
    const art = node('div', 'cold-start-art');
    const illustration = node('img');
    illustration.src = 'assets/lingxi-upload-illustration.svg'; illustration.alt = '';
    art.append(illustration, node('span', 'cold-start-spark', '✦'));
    const title = node('h3', '', isDeck ? '让你的代表作，成为下一份 PPT 的起点' : '创建我的专属模板');
    title.append(node('span', 'template-free-tag', '限免'));
    const benefits = node('div', 'cold-start-benefits');
    for (const text of isDeck ? ['沿用视觉风格', '参考叙事结构', '一键做同款'] : ['保留配色字体', '复用页面版式', '下次直接使用']) {
      const item = node('span'); item.append(node('i', '', '✓'), document.createTextNode(text)); benefits.append(item);
    }
    const actions = node('div', 'cold-start-actions');
    const local = workflow.button('上传本地文档', () => localUpload(kind), 'workflow-button cold-start-primary');
    const cloud = workflow.button('上传云文档', () => workspaceUpload(kind), 'workflow-button');
    const computer = node('i'); computer.dataset.icon = 'computer';
    const cloudIcon = node('i'); cloudIcon.dataset.icon = 'cloud';
    local.prepend(computer); cloud.prepend(cloudIcon); actions.append(local, cloud);
    panel.append(art, title, benefits, actions);
    return panel;
  }

  function uploadEntry(kind = 'template') {
    const label = kind === 'decks' ? '上传PPT' : '上传模板';
    const entry = workflow.button('', () => upload(kind), 'template-upload-card');
    entry.setAttribute('aria-label', label);
    const cover = node('span', 'template-upload-cover');
    const image = node('img'); image.src = 'assets/lingxi-template-import.png'; image.alt = '';
    cover.append(image, node('span', 'template-upload-plus', '+'));
    const caption = node('span', 'template-upload-caption', label);
    caption.append(node('span', 'template-free-tag', '限免'));
    entry.append(cover, caption);
    return entry;
  }

  function preview(template, options = {}) {
    stopAnimations();
    const pages = pagesOf(template);
    const body = node('div', 'template-preview');
    const stage = node('div', 'template-preview-stage');
    const image = node('img');
    image.alt = template.title + '模板预览';
    const error = node('p', 'workflow-error');
    error.setAttribute('role', 'status');
    image.addEventListener('error', () => { error.textContent = '这页预览暂时无法加载，请切换其他页。'; });
    image.addEventListener('load', () => { error.textContent = ''; });
    const counter = node('span', 'template-preview-counter');
    counter.setAttribute('aria-live', 'polite');
    let current = 0;
    const previous = workflow.button('‹', () => show(current - 1), 'template-page-arrow previous');
    const next = workflow.button('›', () => show(current + 1), 'template-page-arrow next');
    previous.setAttribute('aria-label', '上一页');
    next.setAttribute('aria-label', '下一页');
    stage.append(image, previous, next);
    const thumbs = node('div', 'template-preview-thumbs');
    thumbs.setAttribute('aria-label', '当前模板页面');
    const controls = pages.map((src, index) => {
      const control = workflow.button('', () => show(index), 'template-preview-thumb');
      const thumbnail = node('img');
      thumbnail.src = src;
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      control.setAttribute('aria-label', '预览第 ' + (index + 1) + ' 页');
      control.append(thumbnail, node('span', '', String(index + 1)));
      thumbs.append(control);
      return control;
    });
    const footer = node('footer', 'template-preview-footer');
    footer.append(node('span', 'template-preview-title', template.title), workflow.button('取消', () => dialog.close()),
      workflow.button(options.useLabel || '使用此模板', () => { dialog.close(); if (options.onUse) options.onUse(); else use(template); }, 'workflow-button primary'));
    body.append(stage, error, counter, thumbs, footer);
    if (template.previewKind === 'content') body.prepend(node('p', 'template-preview-note', '内容预览按模板配色和文字生成'));
    function show(index) {
      current = Math.max(0, Math.min(pages.length - 1, index));
      if (pages.length) image.src = pages[current];
      else { image.hidden = true; error.textContent = '此模板没有可用的截图预览。'; }
      counter.textContent = pages.length ? (current + 1) + ' / ' + pages.length : '暂无预览';
      previous.disabled = current <= 0;
      next.disabled = current >= pages.length - 1;
      controls.forEach((control, i) => control.setAttribute('aria-current', String(i === current)));
      controls[current]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    showDialog('模板预览', body);
    dialog.classList.add('template-preview-dialog');
    show(0);
    const keys = (event) => {
      if (event.target.matches('input,textarea')) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
    };
    dialog.addEventListener('keydown', keys);
    dialog.addEventListener('close', () => dialog.removeEventListener('keydown', keys), { once: true });
  }

  function favorite(template, sourceId) {
    if (workflow.snapshot().templates.some((item) => (item.sourceId || item.id) === sourceId)) {
      workflow.notify('已在我的模板中');
      return;
    }
    if (!workflow.storeTemplate({ ...template, id: slidesEngine.createId(), sourceId })) return;
    workflow.notify('已收藏到我的模板');
  }

  async function deckTemplate(deck) {
    if (deck.slides?.length && !deck.pages?.length) {
      const blob = await slidesEngine.makePowerPoint(deck);
      return slidesEngine.inspectTemplate(new File([blob], deck.title + '.pptx'));
    }
    const image = deck.image ? (/^(data:|assets\/)/.test(deck.image) ? deck.image : 'assets/' + deck.image) : '';
    return { title: deck.title, theme: deck.theme || slidesEngine.officialTheme(0), image, pages: deck.pages || [image].filter(Boolean), previewKind: deck.previewKind };
  }

  async function favoriteDeck(deck) {
    try { favorite(await deckTemplate(deck), 'deck-' + deck.id); }
    catch { workflow.notify('收藏失败，请重试。'); }
  }

  async function remix(deck) {
    try {
      const template = await deckTemplate(deck);
      workflow.route();
      chooseTemplate({ ...template, id: 'deck-' + deck.id });
      startDraft('参考《' + deck.title + '》的风格制作PPT，主题：');
      workflow.notify('已带入同款风格，填写新主题即可开始');
    } catch { workflow.notify('无法读取这份PPT的风格，请重试。'); }
  }

  function upload(kind = 'template') {
    const isDeck = kind === 'decks';
    const body = node('div', 'template-upload-body');
    const art = node('img', 'template-upload-illustration'); art.src = 'assets/lingxi-upload-illustration.svg'; art.alt = '';
    const heading = node('h3', '', isDeck ? '上传PPT代表作' : '创建我的专属模板');
    heading.append(node('span', 'template-free-tag', '限免'));
    body.append(art, heading,
      node('p', '', isDeck ? '上传自己的代表作 PPT，灵犀会学习、记忆和应用你的模板和叙事风格。' : '上传一份 PPT，保存为模板，你的专属风格都会被记住'));
    const choices = node('div', 'template-upload-choices');
    const local = workflow.button('上传本地文档', () => localUpload(kind));
    const cloud = workflow.button('上传云文档', () => workspaceUpload(kind));
    const localIcon = node('i'); localIcon.dataset.icon = 'computer'; local.prepend(localIcon);
    const cloudIcon = node('i'); cloudIcon.dataset.icon = 'cloud'; cloud.prepend(cloudIcon);
    choices.append(local, cloud);
    body.append(choices, node('small', '', '支持 PPTX、POTX，单个文件不超过 25 MB'));
    showDialog(isDeck ? '上传PPT' : '上传模板', body);
    dialog.classList.add('template-upload-dialog');
  }

  function save(template) {
    const exists = template.sourceId && workflow.snapshot().templates.some((item) => item.sourceId === template.sourceId);
    if (!exists && !workflow.storeTemplate(template)) throw Error('模板未能保存，请检查浏览器存储空间。');
    tab = 'personal';
    query = '';
    $('#template-search').value = '';
    render();
    dialog.close();
    $('.templates').scrollIntoView({ block: 'start' });
    workflow.notify('模板已保存到我的模板');
  }

  async function savePPT(file, inspected, view) {
    await workflow.importDeck(file, inspected);
    if (!view.isConnected) {
      workflow.notify('PPT已保存到我的PPT');
      return;
    }
    tab = 'decks';
    query = '';
    $('#template-search').value = '';
    render();
    dialog.close();
    $('.templates').scrollIntoView({ block: 'start' });
    workflow.notify('PPT已保存到我的PPT');
  }

  function localUpload(kind = 'template') {
    const form = node('form', 'workflow-form');
    const file = node('input');
    file.type = 'file';
    file.accept = '.pptx,.potx';
    file.required = true;
    file.setAttribute('aria-label', kind === 'decks' ? '选择 PowerPoint 文件' : '选择 PowerPoint 模板');
    const drop = node('label', 'template-dropzone');
    drop.append(node('strong', '', '点击选择或拖拽 PPT 文件到这里'), node('span', '', 'PPTX / POTX · 最大 25 MB'), file);
    const error = node('p', 'workflow-error');
    error.setAttribute('role', 'alert');
    const status = node('p', 'template-upload-status');
    status.setAttribute('role', 'status');
    const submit = node('button', 'workflow-button primary', '导入');
    submit.type = 'submit';
    let pendingFile;
    function select(picked) {
      pendingFile = picked;
      status.textContent = picked ? picked.name : '';
      error.textContent = '';
    }
    file.addEventListener('change', () => select(file.files[0]));
    drop.addEventListener('dragover', (event) => { event.preventDefault(); drop.classList.add('dragging'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
    drop.addEventListener('drop', (event) => {
      event.preventDefault();
      drop.classList.remove('dragging');
      file.required = false;
      select(event.dataTransfer.files[0]);
    });
    form.append(drop, status, error, submit, workflow.button('返回', () => upload(kind)));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!pendingFile || submit.disabled) return;
      submit.disabled = true;
      file.disabled = true;
      error.textContent = '';
      status.textContent = '正在解析模板和生成预览…';
      try {
        const template = await slidesEngine.inspectTemplate(pendingFile);
        if (form.isConnected) {
          if (kind === 'decks') await savePPT(pendingFile, template, form);
          else save(template);
        }
      } catch (problem) {
        if (form.isConnected) { error.textContent = problem.message || '无法读取此模板，请重试。'; status.textContent = ''; }
      } finally {
        submit.disabled = false;
        file.disabled = false;
      }
    });
    showDialog('上传本地文档', form);
  }

  function workspaceUpload(kind = 'template') {
    const body = node('div', 'workflow-form');
    body.append(node('p', '', kind === 'decks' ? '从当前工作区添加演示文稿。WPS 云文档需要连接授权。' : '从当前工作区选择演示文稿并保存为模板。WPS 云文档需要连接授权。'));
    const search = node('input', 'dialog-search');
    search.type = 'search';
    search.placeholder = '搜索文件';
    search.setAttribute('aria-label', '搜索文件');
    const list = node('div', 'template-document-list');
    const error = node('p', 'workflow-error');
    error.setAttribute('role', 'alert');
    let selected;
    const submit = workflow.button('确定', async () => {
      if (!selected) return;
      submit.disabled = true;
      error.textContent = '';
      try {
        const blob = selected.sourceFileId ? await slidesEngine.readFile(selected.sourceFileId) : await slidesEngine.makePowerPoint(selected);
        if (!blob) throw Error('原文件未找到，请重新上传。');
        const file = new File([blob], selected.title + '.pptx');
        const template = await slidesEngine.inspectTemplate(file);
        template.sourceId = 'deck-' + selected.id;
        if (body.isConnected) {
          if (kind === 'decks') await savePPT(file, template, body);
          else save(template);
        }
      } catch (problem) {
        if (body.isConnected) error.textContent = problem.message || '模板保存失败，请重试。';
      } finally { submit.disabled = false; }
    }, 'workflow-button primary');
    submit.disabled = true;
    function populate() {
      const matches = workflow.snapshot().decks.filter((deck) => deck.title.toLowerCase().includes(search.value.toLowerCase()));
      list.replaceChildren(...matches.map((deck) => {
        const control = workflow.button(deck.title + '.pptx', () => {
          selected = deck;
          submit.disabled = false;
          for (const item of list.children) item.setAttribute('aria-pressed', String(item === control));
        }, 'template-document-row');
        control.setAttribute('aria-pressed', String(selected?.id === deck.id));
        return control;
      }));
      if (!matches.length) list.append(node('p', 'workflow-empty', '暂无可选演示，请先生成 PPT 或上传本地文档'));
      if (!matches.some((deck) => deck.id === selected?.id)) { selected = null; submit.disabled = true; }
    }
    search.addEventListener('input', populate);
    body.append(search, list, error, submit, workflow.button('返回', () => upload(kind)));
    populate();
    showDialog(kind === 'decks' ? '选择PPT' : '选择 PPT 模板', body);
  }

  function showTab(value, scene) {
    tab = value;
    query = '';
    $('#template-search').value = '';
    if (scene) { category = scene; style = '全部'; color = '全部'; }
    render();
    $('.templates').scrollIntoView({ block: 'start' });
  }

  return { render, preview, upload, favoriteDeck, remix, showTab };
})();
