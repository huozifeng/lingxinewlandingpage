'use strict';

const homeBanners = (() => {
  let current = 0;
  let initialized = false;
  const banners = [
    { label: '年终汇报', title: '把这一年的工作，讲出重点', description: '工作成果、关键数据、经验复盘、明年计划。上传汇报材料，把这一年的重点整理成PPT。', action: '上传汇报材料', secondary: '挑选汇报模板', tone: 'amber', icon: 'powerpoint' },
    { label: '我的模板', title: '用自己的模板，更快开始', description: '公司模板、熟悉的配色和字体。选好模板，把时间留给内容。', action: '上传自己的模板', secondary: '从我的模板开始', tone: 'blue', icon: 'slides' },
    { label: '从你的风格开始', title: '用代表作做同款，让每一份PPT都像你', description: '上传自己的代表作 PPT，灵犀会学习、记忆和应用你的模板和叙事风格。', action: '上传代表作PPT', secondary: '用我的PPT做同款', tone: 'violet', icon: 'slides' },
  ];

  function uploadReport() {
    const template = lingxiTemplates.find((item) => item.title === '蓝色商务风工作汇报工作总结PPT模板');
    if (!selectedTemplate && template) chooseTemplate(template, false);
    if (!prompt.value.trim()) startDraft('请根据上传的汇报材料制作年终工作汇报PPT，突出工作成果、关键数据、复盘与明年计划。');
    selectSkill('document');
    filePicker.click();
  }

  function primary(index) {
    switch (index) {
      case 2: templateLibrary.upload('decks'); break;
      case 0: uploadReport(); break;
      case 1: templateLibrary.upload(); break;
    }
  }

  function secondary(index) {
    switch (index) {
      case 2: templateLibrary.showTab('decks'); break;
      case 0: templateLibrary.showTab('official', '总结汇报'); break;
      case 1: templateLibrary.showTab('personal'); break;
    }
  }

  function images(index) {
    const templates = workflow.snapshot().templates;
    if (index === 1 && templates.length) {
      return [templates[0].image || lingxiTemplates[0].image, templates[1]?.image || templates[0].image || lingxiTemplates[1].image];
    }
    const groups = [[36, 5], [0, 16], [4, 2]];
    return groups[index].map((item) => lingxiTemplates[item].image);
  }

  function select(index) {
    current = index;
    const banner = banners[index];
    const hasTemplates = workflow.snapshot().templates.length > 0;
    const copy = node('div', 'hero-copy banner-copy');
    copy.append(node('span', 'banner-eyebrow', index === 1 ? '从自己的模板开始' : banner.label),
      node('h1', '', banner.title), node('p', '', banner.description));
    const actions = node('div', 'banner-actions');
    actions.append(workflow.button(banner.action + ' →', () => primary(index), 'banner-primary'),
      workflow.button(banner.secondary, () => secondary(index), 'banner-secondary'));
    copy.append(actions);
    const art = node('div', 'hero-art banner-art');
    art.setAttribute('aria-hidden', 'true');
    const icon = node('i', 'banner-art-icon');
    icon.dataset.icon = banner.icon;
    art.append(icon);
    for (const [i, source] of images(index).entries()) {
      const image = node('img', 'banner-slide banner-slide-' + i);
      image.src = source;
      image.alt = '';
      art.append(image);
    }
    if (index === 0) {
      const summary = node('div', 'banner-outline');
      summary.append(node('strong', '', '年终汇报'), node('span', '', '成果与数据'), node('span', '', '复盘与计划'));
      art.append(summary);
    }
    hero.className = 'hero action-banner banner-' + banner.tone;
    hero.replaceChildren(copy, art);
    for (const control of $('#pagination').children) {
      const active = Number(control.dataset.hero) === index;
      control.setAttribute('aria-current', String(active));
      control.setAttribute('aria-pressed', String(active));
    }
  }

  function start() {
    const controls = banners.map((banner, index) => {
      const control = workflow.button('', () => select(index), 'banner-tab');
      control.dataset.hero = index;
      control.setAttribute('aria-label', banner.label);
      control.setAttribute('aria-controls', 'hero');
      return control;
    });
    $('#pagination').replaceChildren(...controls);
    initialized = true;
    select(workflow.snapshot().templates.length ? 1 : 0);
  }

  function refresh() { if (initialized) select(current); }
  return { start, select, refresh };
})();
