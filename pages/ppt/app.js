'use strict';

const $ = (selector) => document.querySelector(selector);
const sidebarGroups = [
  ['我的 Manus', [['插件与技能', 'plugins'], ['自动化', 'automation'], ['电脑', 'computer']]],
  ['探索', [['网站', 'site'], ['幻灯片', 'slides'], ['视频', 'video']]],
  ['项目', [['lx learning', 'folder']]],
  ['任务', [
    ['制作《项脊轩志》介绍PPT'], ['制作介绍脑机接口最新研究的30页PPT'],
    ['制作5页人工智能素养培训PPT'], ['制作转正答辩PPT的步骤'], ['如何制作转正答辩PPT根据模板和总结文档'],
    ['回避型依恋人格研究进展PPT制作'], ['如何用设计风格制作查理曼加冕PPT'], ['云南自由行7日PPT制作'],
    ['制作2025年度总结与转正申请PPT'], ['如何测试和使用GitHub连接器功能'], ['如何修改电脑触控板方向'],
    ['manus的连接器有什么用途'], ['如何设置自动化网络监控和定期摘要'], ['新增skill目录并概述每个skill'],
    ['2025年年终总结PPT模板制作'], ['Skill规范文件搜索与评审指南'], ['夏日逃逸时尚品牌社交媒体广告创意设计'],
    ['梅雨天介绍PPT制作'], ['Manus连接器技术实现和IM连接场景分析'], ['我的notion中有哪些文件'],
  ]],
];
const quickLinks = [['新建任务', 'edit'], ['新建对话', 'chat-add'], ['资料库', 'library']];
const hero = $('#hero');
const prompt = $('#prompt');
const composer = $('#composer');
const filePicker = $('#file-picker');
const popover = $('#popover');
const dialog = $('#dialog');
const dialogBody = $('#dialog-body');
const templateGrid = $('#template-grid');
const scrollViewport = $('#scroll-viewport');
const formats = [
  { title: 'PowerPoint', detail: '原生 PowerPoint 文件，更适合工作场景。' },
  { title: 'HTML', detail: '像做网页一样做演示文稿，快速且灵活。' },
  { title: '图片', detail: '将每页演示呈现为独立图片。' },
];
const connectors = ['Notion', 'GitHub', 'Google Calendar', 'Google Workspace', 'Google Analytics', 'Google Search Console'];
const skills = [
  { id: 'template', name: '模板生成PPT', hint: '选好风格，一键成稿', icon: 'slides' },
  { id: 'document', name: '文档生成PPT', hint: '上传资料，提炼成页', icon: 'library' },
  { id: 'edit', name: 'AI编辑PPT', hint: '修改内容，优化表达', icon: 'edit' },
  { id: 'speech', name: '撰写演讲稿', hint: '逐页梳理，轻松开讲', icon: 'mic' },
  { id: 'single', name: '生成单页PPT', hint: '聚焦一个观点', icon: 'powerpoint' },
];
const savedDraft = workflow.snapshot().draft;
let menuTrigger;
let tab = 'official';
let selectedTemplate = savedDraft.template || null;
let selectedProject = savedDraft.projectId || '';
let selectedFormat = formats.some(({ title }) => title === savedDraft.format) ? savedDraft.format : 'PowerPoint';
let selectedRuntime = savedDraft.runtime === '对话模式' ? '对话模式' : '专家模式 · 云端';
let selectedModel = savedDraft.model === 'Max 模式' ? 'Max 模式' : 'Pro 模式';
let attachedFiles = [];
let recognition;
let activeSkill = skills.some((skill) => skill.id === savedDraft.skill) ? savedDraft.skill : '';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function navButton([label, icon]) {
  const button = node('button', icon ? 'nav-item' : 'nav-item task');
  button.dataset.nav = label;
  if (label === '幻灯片') button.setAttribute('aria-current', 'page');
  if (icon) {
    const glyph = node('i');
    glyph.dataset.icon = icon;
    button.append(glyph);
  }
  button.append(node('span', '', label));
  return button;
}

function renderNav() {
  $('#quick-links').append(...quickLinks.map(navButton));
  for (const [label, rows] of sidebarGroups) {
    const section = node('section', 'nav-section');
    const toggle = node('button', 'section-label', label);
    const links = node('div');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.addEventListener('click', () => {
      links.hidden = !links.hidden;
      toggle.setAttribute('aria-expanded', String(!links.hidden));
    });
    links.append(...rows.map(navButton));
    section.append(toggle, links);
    $('#nav-groups').append(section);
  }
}

function renderSkills() {
  $('#skill-grid').replaceChildren(...skills.map((skill) => {
    const control = workflow.button('', () => selectSkill(skill.id), 'skill-capsule ' + skill.id);
    control.setAttribute('aria-label', skill.name);
    control.setAttribute('aria-pressed', String(activeSkill === skill.id));
    const glyph = node('i', 'skill-glyph');
    glyph.dataset.icon = skill.icon;
    glyph.setAttribute('aria-hidden', 'true');
    const copy = node('span', 'skill-copy');
    copy.append(node('strong', '', skill.name), node('small', '', skill.hint));
    control.append(glyph, copy);
    return control;
  }));
  renderSelectedSkill();
}

function showSkillsTab(value) {
  tab = value;
  renderTemplates();
  $('.templates').scrollIntoView({ block: 'start' });
}

function selectSkill(id) {
  const previous = skills.find((skill) => skill.id === activeSkill);
  if (previous && prompt.value.startsWith(previous.name + '：')) {
    prompt.value = prompt.value.slice(previous.name.length + 1);
  }
  activeSkill = id;
  const selected = skills.find((skill) => skill.id === id);
  if (selected && !prompt.value.startsWith(selected.name + '：')) prompt.value = selected.name + '：' + prompt.value;
  renderSkills();
  workflow.saveDraft();
  prompt.focus({ preventScroll: true });
}

function composerText() {
  const selected = skills.find((skill) => skill.id === activeSkill);
  const prefix = selected?.name + '：';
  return selected && prompt.value.startsWith(prefix) ? prompt.value.slice(prefix.length) : prompt.value;
}

function renderSelectedSkill() {
  const selected = skills.find((skill) => skill.id === activeSkill);
  const chip = $('#selected-skill');
  chip.replaceChildren();
  chip.hidden = !selected;
  composer.classList.toggle('has-skill', Boolean(selected));
  if (selected) {
    const icon = node('i');
    icon.dataset.icon = selected.icon;
    icon.setAttribute('aria-hidden', 'true');
    const cancel = workflow.button('×', () => selectSkill(''), 'selected-skill-remove');
    cancel.setAttribute('aria-label', '取消选择' + selected.name);
    chip.append(icon, node('span', '', selected.name), cancel);
  }
  updatePrompt();
}

function showSpeechWriter() {
  const body = node('div', 'workflow-form');
  const decks = workflow.snapshot().decks.filter((deck) => deck.slides?.length);
  if (!decks.length) {
    body.append(node('p', '', '先生成一份PPT，即可根据每页内容整理演讲稿。'),
      workflow.button('开始制作PPT', () => { dialog.close(); prompt.focus(); }, 'workflow-button primary'));
    showDialog('撰写演讲稿', body);
    return;
  }
  const label = node('label', '', '选择PPT');
  label.htmlFor = 'speech-deck';
  const choice = node('select', 'dialog-search');
  choice.id = 'speech-deck';
  decks.forEach((deck) => {
    const option = node('option', '', deck.title);
    option.value = deck.id;
    choice.append(option);
  });
  const script = node('textarea', 'speech-script');
  script.setAttribute('aria-label', '演讲稿');
  const update = () => {
    const deck = decks.find((item) => item.id === choice.value);
    script.value = deck.slides.map((slide, index) => {
      const introduction = index === 0 ? '大家好，今天分享的主题是「' + slide.title + '」。' : '接下来，我们来看「' + slide.title + '」。';
      return '第 ' + (index + 1) + ' 页 · ' + slide.title + '\n' + introduction + '\n' + slide.points.join('。\n') + (slide.points.length ? '。' : '');
    }).join('\n\n');
  };
  choice.addEventListener('change', update);
  const download = workflow.button('下载演讲稿', () => {
    const url = URL.createObjectURL(new Blob([script.value], { type: 'text/plain;charset=utf-8' }));
    const link = node('a');
    link.href = url;
    link.download = '演讲稿.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'workflow-button primary');
  body.append(label, choice, node('p', 'task-meta', '按现有幻灯片内容整理，可继续编辑。'), script, download);
  update();
  showDialog('撰写演讲稿', body);
}

function renderUserNavigation() {
  const projects = document.querySelectorAll('.nav-section')[2].lastElementChild;
  const tasks = document.querySelectorAll('.nav-section')[3].lastElementChild;
  projects.replaceChildren(...workflow.snapshot().projects.map((project) => {
    const control = navButton([project.title, 'folder']);
    control.dataset.projectId = project.id;
    return control;
  }));
  tasks.replaceChildren(...workflow.snapshot().decks.map((deck) => {
    const control = navButton([deck.title]);
    control.dataset.taskId = deck.id;
    return control;
  }), ...sidebarGroups[3][1].map(navButton));
}

function renderTemplates() {
  templateLibrary.render();
}

function showDialog(title, body) {
  dialog.classList.remove('wide-dialog');
  $('#dialog-title').textContent = title;
  dialogBody.replaceChildren(typeof body === 'string' ? node('p', '', body) : body);
  if (!dialog.open) dialog.showModal();
}

function showSearch() {
  const contents = node('div');
  const input = node('input', 'dialog-search');
  input.type = 'search';
  input.placeholder = '搜索任务或幻灯片';
  const results = node('div', 'dialog-results');
  input.addEventListener('input', () => {
    const term = input.value.trim().toLowerCase();
    results.replaceChildren();
    if (!term) return;
    for (const deck of workflow.library().filter(({ title }) => title.toLowerCase().includes(term))) {
      results.append(workflow.button(deck.title, () => { dialog.close(); workflow.openDeck(deck); }));
    }
    for (const [name] of sidebarGroups[3][1].filter(([title]) => title.toLowerCase().includes(term))) {
      results.append(workflow.button(name, () => { dialog.close(); workflow.route(); startDraft(name); }));
    }
    if (!results.children.length) results.append(node('p', 'workflow-empty', '未找到结果'));
  });
  contents.append(input, results);
  showDialog('搜索', contents);
  input.focus();
}

function startDraft(text = '') {
  prompt.value = text;
  updatePrompt();
  workflow.saveDraft();
  prompt.focus({ preventScroll: true });
}

function readComposerDraft() {
  return {
    prompt: prompt.value, template: selectedTemplate, projectId: selectedProject, format: selectedFormat,
    runtime: selectedRuntime, model: selectedModel, skill: activeSkill, connectors: workflow.snapshot().connectors,
  };
}

function clearComposerAfterSubmit() {
  attachedFiles = [];
  selectedTemplate = null;
  prompt.value = '';
  activeSkill = '';
  renderSkills();
  updateAttachments();
}

function chooseProject(id) {
  const project = workflow.snapshot().projects.find((item) => item.id === id);
  selectedProject = project?.id || '';
  $('[data-menu="projects"] span').textContent = project?.title || '选择项目（可选）';
  workflow.saveDraft();
}

function chooseTemplate(template, focus = true) {
  selectedTemplate = template;
  updateAttachments();
  workflow.saveDraft();
  if (focus) prompt.focus({ preventScroll: true });
}

function updatePrompt() {
  $('.send').disabled = !(composerText().trim() || attachedFiles.length || activeSkill === 'speech' || activeSkill === 'edit');
  prompt.style.height = '66px';
  prompt.style.height = Math.min(174, Math.max(66, prompt.scrollHeight)) + 'px';
}

function updateAttachments() {
  const list = $('#attachments');
  const items = attachedFiles.map((file) => ({
    title: file.name, clear: () => {
      attachedFiles = attachedFiles.filter((item) => item !== file);
      updateAttachments();
    },
  }));
  if (selectedTemplate) items.unshift({ title: '模板 · ' + selectedTemplate.title, clear: () => chooseTemplate(null) });
  for (const name of workflow.snapshot().connectors) {
    items.push({ title: name, clear: () => { workflow.setConnector(name, false); updateAttachments(); } });
  }
  list.replaceChildren(...items.map(({ title, clear }) => {
    const chip = node('span', 'attachment-chip');
    const remove = workflow.button('×', clear, 'attachment-remove');
    remove.setAttribute('aria-label', '移除 ' + title);
    if (title.startsWith('模板 · ') && selectedTemplate?.image) {
      const preview = workflow.button('', () => templateLibrary.preview(selectedTemplate), 'attachment-preview');
      const image = node('img');
      image.src = selectedTemplate.image;
      image.alt = '';
      preview.append(image, node('span', '', selectedTemplate.title));
      chip.append(preview, remove);
    } else chip.append(node('span', '', title), remove);
    return chip;
  }));
  list.hidden = !items.length;
  updatePrompt();
}

function addFiles(files) {
  const usable = [...files].filter((file) => file.size <= 25 * 1024 * 1024);
  if (usable.length < files.length) workflow.notify('超过 25 MB 的附件未添加。');
  attachedFiles = [...new Map([...attachedFiles, ...usable].map((file) => [
    [file.name, file.size, file.lastModified].join('/'), file,
  ])).values()];
  updateAttachments();
}

function closeMenu() {
  popover.hidden = true;
  menuTrigger?.setAttribute('aria-expanded', 'false');
  menuTrigger = null;
}

function menuButton({ title, detail, run, selected, role, disabled, icon, submenu }) {
  if (!icon && menuTrigger?.classList.contains('workspace-card-more')) icon = ({ '预览': 'preview', '重命名': 'rename', '删除': 'delete', '下载': 'download', '做同款': 'remix', '收藏到我的模板': 'bookmark' })[title];
  const option = workflow.button('', (event) => {
    event.stopPropagation();
    const trigger = menuTrigger;
    closeMenu();
    trigger?.focus();
    run();
  }, 'option-row');
  option.role = role || 'menuitem';
  if (title === '删除') option.classList.add('danger');
  option.disabled = Boolean(disabled);
  if (selected !== undefined) option.setAttribute(role === 'option' ? 'aria-selected' : 'aria-checked', String(selected));
  if (icon) {
    const glyph = node('i', 'option-icon');
    glyph.dataset.icon = 'menu-' + icon;
    glyph.setAttribute('aria-hidden', 'true');
    option.append(glyph);
  }
  option.append(node('span', 'option-title', title));
  if (detail) option.append(node('small', 'option-detail', detail));
  if (selected) option.append(node('span', 'option-check', '✓'));
  if (submenu) {
    const arrow = node('i', 'chevron right option-submenu');
    arrow.setAttribute('aria-hidden', 'true');
    option.setAttribute('aria-haspopup', 'menu');
    option.append(arrow);
  }
  return option;
}

function openOptions(trigger, items, extra = {}) {
  const alreadyOpen = menuTrigger === trigger;
  closeMenu();
  if (alreadyOpen) return;
  const { search, role, label, menuClass } = extra;
  const cardMenu = trigger.classList.contains('workspace-card-more');
  popover.className = 'popover' + (cardMenu ? ' template-card-menu' : '') + (menuClass ? ' ' + menuClass : '');
  popover.setAttribute('role', role || 'menu');
  if (label) popover.setAttribute('aria-label', label);
  else popover.removeAttribute('aria-label');
  const list = node('div', 'option-list');
  const update = (term = '') => {
    const matches = items.filter(({ title }) => title.toLowerCase().includes(term.toLowerCase()));
    list.replaceChildren(...matches.map(menuButton));
    if (!matches.length) list.append(node('p', 'workflow-empty', '未找到结果'));
  };
  popover.replaceChildren();
  if (search) {
    const input = node('input', 'dialog-search option-search');
    input.type = 'search';
    input.placeholder = search;
    input.setAttribute('aria-label', search);
    input.addEventListener('input', () => update(input.value.trim()));
    popover.append(input);
  }
  popover.append(list);
  menuTrigger = trigger;
  update();
  menuTrigger = trigger;
  trigger.setAttribute('aria-expanded', 'true');
  popover.hidden = false;
  const rect = trigger.getBoundingClientRect();
  const menuHeight = popover.offsetHeight;
  popover.style.left = Math.max(8, Math.min(cardMenu ? rect.right - popover.offsetWidth : rect.left, innerWidth - popover.offsetWidth - 8)) + 'px';
  const below = rect.bottom + menuHeight + 8 <= innerHeight && !trigger.closest('.composer-dock');
  popover.style.top = Math.max(8, below ? rect.bottom + 6 : rect.top - menuHeight - 6) + 'px';
  popover.querySelector('input,button')?.focus();
}

function serviceDialog(title, detail) {
  const contents = node('div', 'workflow-form');
  const link = node('a', 'workflow-button', '打开 Manus');
  link.href = 'https://manus.im/app/slides';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  contents.append(node('p', '', detail), link);
  showDialog(title, contents);
}

function openMenu(trigger) {
  let options;
  switch (trigger.dataset.menu) {
    case 'models':
      options = [
        ...['Pro 模式', 'Max 模式'].map((title) => ({
          title, detail: title === 'Pro 模式' ? '适用于日常任务' : '面向复杂任务',
          selected: selectedModel === title, role: 'menuitemradio',
          run: () => { selectedModel = title; trigger.querySelector('span').textContent = title; workflow.saveDraft(); },
        })),
        { title: '选择其他模型', run: () => showDialog('选择其他模型', '接入模型服务后，可在此选择更多模型。') },
        { title: '输出格式 · ' + selectedFormat, run: () => openOptions(trigger, formats.map(({ title, detail }) => ({
          title, detail, selected: selectedFormat === title, role: 'option',
          run: () => { selectedFormat = title; workflow.saveDraft(); },
        })), { role: 'listbox', label: 'Slides style' }) },
      ];
      break;
    case 'projects':
      options = workflow.snapshot().projects.map(({ id, title }) => ({
        title, selected: selectedProject === id, role: 'menuitemradio', run: () => chooseProject(id),
      }));
      if (selectedProject) options.unshift({ title: '清除项目', run: () => chooseProject('') });
      options.push({ title: '新项目', run: workflow.createProject });
      break;
    case 'runtime':
      options = ['专家模式 · 云端', '对话模式'].map((title) => ({
        title, selected: selectedRuntime === title, role: 'menuitemradio',
        detail: title === '专家模式 · 云端' ? '规划任务并完成演示创作' : '快速问答与交流',
        run: () => {
          selectedRuntime = title;
          trigger.querySelector('span').textContent = title;
          workflow.saveDraft();
        },
      }));
      break;
    case 'connectors':
      options = connectors.map((title) => ({
        title, selected: workflow.snapshot().connectors.includes(title), role: 'menuitemcheckbox',
        detail: '本地选择，授权由 Manus 管理',
        run: () => { workflow.setConnector(title, !workflow.snapshot().connectors.includes(title)); updateAttachments(); },
      }));
      options.push({ title: '管理连接器', run: () => serviceDialog('管理连接器', '登录原站后可授权并管理真实连接。') });
      openOptions(trigger, options, { search: '搜索连接器' });
      return;
    case 'attachments':
      options = [
        { title: '添加文件', icon: 'file', submenu: true, run: () => openOptions(trigger, [
          { title: '本地文件', run: () => filePicker.click() },
          { title: 'WPS 云文档', run: showWorkspaceAttachments },
          { title: '上传模板', run: () => templateLibrary.upload() },
        ]) },
        { title: '专业数据源', icon: 'data', submenu: true, run: () => openOptions(trigger, [
          { title: '上传数据表', detail: '选择 CSV、TSV 等数据资料', run: () => filePicker.click() },
          { title: '已有附件', run: showLibrary },
        ]) },
        { title: '技能', icon: 'skill', submenu: true, run: () => openSkills(trigger) },
        { title: '专家', icon: 'expert', submenu: true, run: () => openMenu($('[data-menu="runtime"]')) },
        { title: '连接器', icon: 'connector', submenu: true, run: () => openMenuFromPlus(trigger, 'connectors') },
        { title: '计划', icon: 'plan', disabled: true },
      ];
      openOptions(trigger, options, { label: '添加内容', menuClass: 'composer-plus-menu' });
      return;
  }
  if (options) openOptions(trigger, options);
}

function openMenuFromPlus(trigger, type) {
  const previous = trigger.dataset.menu;
  trigger.dataset.menu = type;
  openMenu(trigger);
  trigger.dataset.menu = previous;
}

function openSkills(trigger = prompt) {
  const choices = [
    ['template', '模板生成PPT'], ['document', '文档生成PPT'], ['edit', 'AI编辑PPT'],
    ['speech', '撰写演讲稿'], ['single', '生成单页PPT'],
  ];
  openOptions(trigger, choices.map(([id, title]) => ({
    title, run: () => {
      prompt.value = prompt.value.replace(/\/$/, '');
      updatePrompt();
      workflow.saveDraft();
      selectSkill(id);
    },
  })), { label: '技能选择' });
}

function showWorkspaceAttachments() {
  const body = node('div', 'workflow-form');
  body.append(node('p', '', '从当前工作区选择演示作为附件。WPS 云文档需要接入授权服务。'));
  const decks = workflow.snapshot().decks.filter((deck) => deck.slides?.length);
  for (const deck of decks) {
    const control = workflow.button(deck.title + '.pptx', async () => {
      control.disabled = true;
      try {
        const blob = await slidesEngine.makePowerPoint(deck);
        if (!body.isConnected) return;
        addFiles([new File([blob], deck.title + '.pptx')]);
        dialog.close();
      } catch { workflow.notify('无法读取这份演示，请重试。'); }
      finally { control.disabled = false; }
    });
    body.append(control);
  }
  if (!decks.length) body.append(node('p', 'workflow-empty', '暂无可选文档，请先上传本地文件或生成演示。'));
  showDialog('选择文档', body);
}

function showLibrary() {
  const contents = node('div', 'workflow-form');
  contents.append(node('p', '', '从当前输入的附件中选择，或上传本地文件。'));
  for (const file of attachedFiles) contents.append(node('span', 'attachment-chip', file.name));
  contents.append(workflow.button('上传文件', () => { dialog.close(); filePicker.click(); }));
  showDialog('资料库', contents);
}

async function voiceInput() {
  if (recognition) { recognition.stop(); return; }
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  try {
    const available = await Speech?.available?.({ langs: ['zh-CN'], processLocally: true });
    if (available !== 'available') {
      workflow.notify('当前浏览器没有可用的中文本地语音识别。');
      return;
    }
    const session = new Speech();
    session.lang = 'zh-CN';
    session.processLocally = true;
    session.onresult = (event) => startDraft([prompt.value, event.results[0][0].transcript].filter(Boolean).join(' '));
    session.onerror = () => workflow.notify('语音输入未完成，请检查麦克风或直接输入。');
    session.onend = () => { recognition = null; };
    session.start();
    recognition = session;
    workflow.notify('正在聆听，点击麦克风结束。');
  } catch {
    recognition = null;
    workflow.notify('语音输入未能启动。');
  }
}

function handleAction(action) {
  switch (action) {
    case 'collapse': {
      const workspace = $('.workspace');
      const collapsed = workspace.classList.toggle('sidebar-collapsed');
      $(collapsed ? '.sidebar-rail [data-action="ppt"]' : '.nav-header [data-action="collapse"]').focus();
      break;
    }
    case 'ppt':
    case 'home': workflow.route(); scrollViewport.scrollTop = 0; break;
    case 'all': workflow.route('all'); break;
    case 'search': showSearch(); break;
    case 'import-template': workflow.selectTemplateFile(); break;
    case 'close': dialog.close(); break;
    case 'offer': showDialog('限时优惠', '每天免费生成 1 份幻灯片。当前倒计时从参考状态开始。'); break;
    case 'mic':
    case 'voice': voiceInput(); break;
    case 'referral': serviceDialog('赚取 2,500 积分', '在原站查看邀请链接和奖励状态。'); break;
    case 'account': serviceDialog('zifeng huo', '在原站管理个人账户与套餐。'); break;
    case 'devices': serviceDialog('设备', '在原站查看和连接 Manus 桌面端设备。'); break;
    case 'notifications': showDialog('通知', '本地工作区暂无通知。'); break;
  }
}

function syncScrollbar() {
  if (!scrollViewport.clientHeight) return;
  const track = scrollViewport.clientHeight - 6;
  const overflow = scrollViewport.scrollHeight - scrollViewport.clientHeight;
  const size = Math.max(40, track * scrollViewport.clientHeight / scrollViewport.scrollHeight - 7);
  const position = overflow > 0 ? 3 + (track - size) * scrollViewport.scrollTop / overflow : 3;
  $('#main').style.setProperty('--scroll-thumb-size', size + 'px');
  $('#main').style.setProperty('--scroll-thumb-top', position + 'px');
}

renderNav();
renderUserNavigation();
renderSkills();
renderTemplates();
prompt.value = savedDraft.prompt || '';
if (activeSkill) {
  const prefix = skills.find((skill) => skill.id === activeSkill).name + '：';
  if (!prompt.value.startsWith(prefix)) prompt.value = prefix + prompt.value;
}
if (selectedProject) chooseProject(selectedProject);
$('[data-menu="models"] span').textContent = selectedModel;
$('[data-menu="runtime"] span').textContent = selectedRuntime;
updateAttachments();

homeBanners.start();
for (const trigger of document.querySelectorAll('[data-menu]')) {
  trigger.setAttribute('aria-haspopup', trigger.dataset.menu === 'formats' ? 'listbox' : 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', () => openMenu(trigger));
}
document.addEventListener('click', (event) => {
  const control = event.target.closest('button');
  if (!event.target.closest('[data-menu], #popover') && menuTrigger !== control) closeMenu();
  if (!control) return;
  if (control.dataset.action) handleAction(control.dataset.action);
  if (control.dataset.tab) {
    tab = control.dataset.tab;
    for (const item of document.querySelectorAll('[data-tab]')) item.setAttribute('aria-selected', String(item === control));
    templateGrid.setAttribute('aria-labelledby', control.id);
    renderTemplates();
    $('.templates').scrollIntoView({ block: 'start' });
  }
  if (control.dataset.projectId) { workflow.route('project', control.dataset.projectId); return; }
  if (control.dataset.taskId) { workflow.route('task', control.dataset.taskId); return; }
  const destination = control.dataset.nav;
  if (!destination) return;
  if (destination === '幻灯片') { workflow.route(); scrollViewport.scrollTop = 0; }
  else if (destination === '资料库') showLibrary();
  else if (destination.startsWith('新建')) { workflow.route(); clearComposerAfterSubmit(); startDraft(); }
  else if (control.classList.contains('task')) { workflow.route(); startDraft(destination); }
  else serviceDialog(destination, '此入口关联 Manus 原站的工作区。');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuTrigger) {
    menuTrigger.focus();
    closeMenu();
  }
  if (event.key.toLowerCase() === 'o' && event.ctrlKey && event.shiftKey) {
    event.preventDefault();
    if (dialog.open) dialog.close();
    workflow.route();
    clearComposerAfterSubmit();
    startDraft();
  }
  if (!menuTrigger || !popover.contains(event.target) || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
  const options = [...popover.querySelectorAll('button')];
  if (!options.length) return;
  event.preventDefault();
  const index = options.indexOf(document.activeElement);
  const offset = event.key === 'ArrowUp' ? -1 : 1;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : Math.max(0, Math.min(index + offset, options.length - 1));
  options[next].focus();
});
prompt.addEventListener('input', () => {
  updatePrompt();
  workflow.saveDraft();
  if (/(?:^|\s)\/$/.test(prompt.value)) openSkills();
});
prompt.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  if (!$('.send').disabled) composer.requestSubmit();
});
filePicker.addEventListener('change', () => {
  addFiles(filePicker.files);
  filePicker.value = '';
});
for (const name of ['dragover', 'drop']) {
  composer.addEventListener(name, (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    if (event.type === 'drop') addFiles(event.dataTransfer.files);
  });
}
prompt.addEventListener('paste', (event) => {
  if (event.clipboardData.files.length) addFiles(event.clipboardData.files);
});
composer.addEventListener('submit', (event) => {
  event.preventDefault();
  if ($('.send').disabled) return;
  if (activeSkill === 'speech') { showSpeechWriter(); return; }
  if (activeSkill === 'edit') {
    showSkillsTab('decks');
    workflow.notify('选择一份PPT打开，点击「编辑」修改页面内容。');
    return;
  }
  if (activeSkill === 'template' && !selectedTemplate) {
    showSkillsTab('official');
    workflow.notify('选择一个模板，再提交创作要求');
    return;
  }
  if (activeSkill === 'document' && !attachedFiles.length) { filePicker.click(); return; }
  const draft = readComposerDraft();
  draft.prompt = composerText().trim() || attachedFiles[0].name.replace(/\.[^.]+$/, '');
  if (activeSkill === 'single' && !/^制作1页PPT(?:\n|$)/.test(draft.prompt)) draft.prompt = '制作1页PPT\n' + draft.prompt;
  workflow.generate(draft, [...attachedFiles]);
});
scrollViewport.addEventListener('scroll', syncScrollbar, { passive: true });
const scrollObserver = new ResizeObserver(syncScrollbar);
scrollObserver.observe(scrollViewport);
scrollObserver.observe($('.page-content'));
workflow.start();
syncScrollbar();
