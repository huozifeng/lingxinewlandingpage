'use strict';

const slidesEngine = (() => {
  function createId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  }

  const storageKey = 'manus-slides.workspace.v2';
  const standard = { background: 'F8F5EF', foreground: '282724', accent: 'CB4B27', font: 'Microsoft YaHei' };
  const palettes = [
    ['F3F0E8', '24211D', 'CF4721'], ['F8EDDC', '382622', 'DA7058'],
    ['10211B', 'F4FAF3', 'BDEE46'], ['EEE8DC', '422A24', '955D47'],
    ['161819', 'F7F8F3', 'CBFF35'], ['122449', 'F1F7FF', '7399FF'],
    ['E8EEF0', '243747', '526C89'], ['232728', 'F1F0EC', '7CA8BF'],
  ];
  const darkTemplates = new Set([2, 4, 5, 7, 12, 14, 16, 17, 18, 20, 22, 28, 29, 30]);
  const seed = () => ({
    decks: [], templates: [], projects: [{ id: 'lx-learning', title: 'lx learning' }],
    favorites: [], locations: {}, connectors: [], draft: {}, offerStart: Date.now(),
  });

  function read() {
    try {
      return { ...seed(), ...JSON.parse(localStorage.getItem(storageKey) || '{}') };
    } catch {
      return seed();
    }
  }

  function save(state) {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function officialTheme(index) {
    const colors = palettes[index] || (darkTemplates.has(index) ? palettes[2] : palettes[0]);
    const [background, foreground, accent] = colors;
    return { ...standard, background, foreground, accent };
  }

  function cleanLine(line) {
    return line.trim().replace(/^(?:[-*•#]+\s*|第\d+页[：:]\s*|\d+[.、)．]\s*)/, '');
  }

  function splitText(value) {
    return value.split(/[\n。；;]+/).map(cleanLine).filter(Boolean);
  }

  function makeSlides(promptText, referenceText) {
    const lines = promptText.split(/\r?\n/).map(cleanLine).filter(Boolean);
    const [headline = promptText, ...outline] = lines.length > 1 ? lines : splitText(promptText);
    const countText = promptText.match(/(?:^|[^\d])(\d{1,2})\s*[页张]/);
    const count = countText ? Math.min(30, Math.max(1, Number(countText[1]))) : Math.min(12, Math.max(5, outline.length + 1));
    const topic = headline.replace(/^(?:请)?(?:帮我)?(?:生成|制作|设计|创建|做)(?:一份|一个)?\s*(?:\d+\s*[张页])?\s*/, '')
      .replace(/\s*(?:的)?(?:PPT|幻灯片|演示文稿)$/i, '').trim() || headline;
    const title = Array.from(topic).slice(0, 76).join('');
    const agenda = [
      ['背景与目标', ['说明为什么现在需要讨论' + title, '列出本次演示的受众与预期结果']],
      ['重点与分析', ['归纳最重要的观察、证据或约束', '补充可核验的案例、对比或数据']],
      ['方案与执行', ['明确优先事项及具体交付物', '为每项行动补充负责人、时间和验收标准']],
      ['总结与下一步', ['总结本次需要达成的共识', '记录待确认的问题及后续安排']],
    ];
    const content = [{ title, points: outline.length ? ['根据提供的大纲整理'] : [] }];
    for (const line of outline) {
      const [heading, ...parts] = line.split(/[：:]/);
      const details = parts.join('：').split(/[；;、]/).map((part) => part.trim()).filter(Boolean);
      content.push({ title: heading, points: details });
    }
    const sources = splitText(referenceText);
    for (let i = 0; content.length < count && i < sources.length && i < 12; i += 3) {
      content.push({ title: '参考材料摘录 ' + (i / 3 + 1), points: sources.slice(i, i + 3) });
    }
    for (const [heading, points] of agenda) {
      if (content.length >= count) break;
      content.push({ title: heading, points });
    }
    while (content.length < count) content.push({ title: '补充材料 ' + (content.length - outline.length), points: ['补充与主题相关的证据或案例'] });
    return { title, slides: content.slice(0, count) };
  }

  async function inspectTemplate(file) {
    const title = file.name.replace(/\.(pptx|potx)$/i, '').slice(0, 120);
    if (!/\.(pptx|potx)$/i.test(file.name) || file.size > 25 * 1024 * 1024) {
      throw Error('请选择 25 MB 以内的 PPTX 或 POTX 文件。');
    }
    let archive;
    try {
      archive = await JSZip.loadAsync(await file.arrayBuffer());
    } catch {
      throw Error('文件损坏或格式不正确，请重新选择 PPTX 或 POTX 文件。');
    }
    if (!archive.file('ppt/presentation.xml')) throw Error('文件里没有 PowerPoint 演示文稿。');
    const part = archive.file(/^ppt\/theme\/theme\d+\.xml$/)[0];
    const theme = { ...standard };
    if (part) {
      const raw = await part.async('string');
      const xml = new DOMParser().parseFromString(raw, 'application/xml');
      const find = (name) => xml.getElementsByTagNameNS('*', name)[0];
      const color = (name, fallback) => {
        const child = find(name)?.firstElementChild;
        const value = child?.getAttribute('lastClr') || child?.getAttribute('val');
        return /^[a-f\d]{6}$/i.test(value || '') ? value.toUpperCase() : fallback;
      };
      theme.background = color('lt1', theme.background);
      theme.foreground = color('dk1', theme.foreground);
      theme.accent = color('accent1', theme.accent);
      const eastAsian = find('majorFont')?.getElementsByTagNameNS('*', 'font');
      const typeface = Array.from(eastAsian || []).find((entry) => entry.getAttribute('script') === 'Hans')?.getAttribute('typeface');
      if (typeface) theme.font = typeface.slice(0, 100);
    }
    const thumbnail = archive.file(/^docProps\/thumbnail\.(png|jpe?g)$/i)[0];
    let image = '';
    if (thumbnail) {
      const bytes = await thumbnail.async('uint8array');
      if (bytes.byteLength <= 180000) {
        const extension = thumbnail.name.endsWith('.png') ? 'png' : 'jpeg';
        image = 'data:image/' + extension + ';base64,' + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
      }
    }
    const presentation = new DOMParser().parseFromString(await archive.file('ppt/presentation.xml').async('string'), 'application/xml');
    const relPart = archive.file('ppt/_rels/presentation.xml.rels');
    if (!relPart) throw Error('文件的幻灯片关系不完整。');
    const relations = new DOMParser().parseFromString(await relPart.async('string'), 'application/xml');
    const targets = new Map(Array.from(relations.getElementsByTagNameNS('*', 'Relationship'), (entry) => [entry.getAttribute('Id'), entry.getAttribute('Target')]));
    const slideIds = Array.from(presentation.getElementsByTagNameNS('*', 'sldId'));
    if (!slideIds.length || slideIds.length > 100) throw Error('请选择包含 1–100 页的 PowerPoint 模板。');
    const pages = [];
    const slides = [];
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const context = canvas.getContext('2d');
    for (const [index, entry] of slideIds.entries()) {
      const relation = entry.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const target = targets.get(relation);
      if (!target || target.includes('..')) throw Error('模板包含无法读取的页面关系。');
      const path = target.startsWith('/') ? target.slice(1) : 'ppt/' + target;
      const part = archive.file(path);
      if (!part) throw Error('模板缺少幻灯片页面。');
      const xml = new DOMParser().parseFromString(await part.async('string'), 'application/xml');
      const text = Array.from(xml.getElementsByTagNameNS('*', 't'), (item) => item.textContent).filter(Boolean);
      const headingIndex = Math.max(0, text.findIndex((value) => !/^\d{1,3}$/.test(value.trim())));
      slides.push({
        title: text[headingIndex] || title,
        points: text.filter((value, position) => position !== headingIndex && !(position === 0 && /^\d{1,3}$/.test(value.trim()))),
      });
      context.fillStyle = '#' + theme.background;
      context.fillRect(0, 0, 640, 360);
      context.fillStyle = '#' + theme.accent;
      context.fillRect(38, 32, 46, 5);
      context.font = 'bold 26px ' + JSON.stringify(theme.font) + ', sans-serif';
      context.fillStyle = '#' + theme.foreground;
      const heading = slides.at(-1).title;
      let y = 85;
      for (const line of fittedLines(context, heading, 560).slice(0, 3)) {
        context.fillText(line, 38, y);
        y += 33;
      }
      context.font = '16px ' + JSON.stringify(theme.font) + ', sans-serif';
      y += 22;
      for (const line of fittedLines(context, slides.at(-1).points.join('  '), 555).slice(0, 5)) {
        if (y > 320) break;
        context.fillText(line, 38, y);
        y += 26;
      }
      context.font = '12px sans-serif';
      context.fillText(String(index + 1), 590, 338);
      pages.push(index === 0 && image ? image : canvas.toDataURL('image/jpeg', .65));
    }
    return { id: createId(), title, theme, image: image || pages[0], pages, slides, previewKind: 'content', slideCount: slideIds.length };
  }

  async function fileStore(mode, operation) {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('manus-slides.files', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(Error('无法打开文件存储，请检查浏览器权限。'));
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction('files', mode);
        const request = operation(transaction.objectStore('files'));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = () => reject(Error('文件未能保存，请检查浏览器存储空间。'));
        transaction.onabort = () => reject(Error('文件存储已取消，请重试。'));
      });
    } finally { database.close(); }
  }

  const storeFile = (id, file) => fileStore('readwrite', (store) => store.put(file, id));
  const readFile = (id) => fileStore('readonly', (store) => store.get(id));
  const removeFile = (id) => fileStore('readwrite', (store) => store.delete(id));

  const escape = (text) => text.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  function makeHTML(deck) {
    const { background, foreground, accent } = deck.theme;
    const contents = deck.slides.map(({ title, points }, index) => (
      '<section><small>' + String(index + 1).padStart(2, '0') + '</small><h1>' + escape(title) +
      '</h1><ul>' + points.map((point) => '<li>' + escape(point) + '</li>').join('') + '</ul></section>'
    )).join('');
    return new Blob([
      '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>' + escape(deck.title) + '</title>',
      '<style>body{margin:0;scroll-snap-type:y mandatory;font:18px/1.5 system-ui;color:#' + foreground +
      ';background:#' + background + '}section{min-height:100dvh;box-sizing:border-box;padding:9vw;scroll-snap-align:start;border-bottom:1px solid #8885}',
      'small{color:#' + accent + '}h1{font-size:clamp(28px,5vw,70px);line-height:1.16}li{max-width:65ch;margin:.85em 0}</style>',
      contents,
    ], { type: 'text/html;charset=utf-8' });
  }

  async function makePowerPoint(deck) {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = deck.title;
    pptx.lang = 'zh-CN';
    for (const [index, { title, points }] of deck.slides.entries()) {
      const slide = pptx.addSlide();
      const { background, foreground, accent, font } = deck.theme;
      slide.background = { color: background };
      slide.addText(String(index + 1).padStart(2, '0'), { x: .8, y: .58, w: 1, h: .3, color: accent, fontSize: 14, fontFace: font, margin: 0 });
      slide.addText(title, { x: .8, y: 1.12, w: 11.65, h: 1.52, color: foreground, fontFace: font, fontSize: index === 0 ? 46 : 34, bold: true, valign: 'top', fit: 'shrink', margin: 0 });
      if (points.length) {
        slide.addText(points.map((text) => ({ text, options: { bullet: true, breakLine: true } })), {
          x: .85, y: 2.85, w: 11.55, h: 3.9, color: foreground, fontFace: font, fontSize: 22, valign: 'top', breakLine: false, fit: 'shrink', margin: 0,
        });
      }
    }
    return pptx.write({ outputType: 'blob', compression: true });
  }

  function fittedLines(context, text, width) {
    const lines = [''];
    for (const char of text) {
      if (context.measureText(lines.at(-1) + char).width > width) lines.push(char);
      else lines[lines.length - 1] += char;
    }
    return lines;
  }

  async function makeImages(deck) {
    const zip = new JSZip();
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    const { background, foreground, accent, font } = deck.theme;
    for (const [index, { title, points }] of deck.slides.entries()) {
      ctx.fillStyle = '#' + background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#' + accent;
      ctx.font = '26px sans-serif';
      ctx.fillText(String(index + 1).padStart(2, '0'), 104, 108);
      ctx.fillStyle = '#' + foreground;
      let y = 188;
      for (let size = 66; size >= 30; size -= 4) {
        ctx.font = 'bold ' + size + 'px ' + JSON.stringify(font) + ', sans-serif';
        const lines = fittedLines(ctx, title, 1375);
        if (lines.length <= 3 || size <= 34) {
          for (const line of lines) { ctx.fillText(line, 104, y); y += size * 1.25; }
          break;
        }
      }
      y += 45;
      ctx.font = '32px ' + JSON.stringify(font) + ', sans-serif';
      for (const point of points) {
        for (const line of fittedLines(ctx, '• ' + point, 1320)) {
          if (y >= 860) break;
          ctx.fillText(line, 114, y);
          y += 46;
        }
        y += 14;
      }
      const image = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      zip.file('slide-' + String(index + 1).padStart(2, '0') + '.png', await image.arrayBuffer());
    }
    return zip.generateAsync({ type: 'blob' });
  }

  async function download(deck, format = deck.format) {
    const name = deck.title.replace(/[\\/:*?"<>|\x00-\x1F]/g, '_');
    const formats = { PowerPoint: ['pptx', makePowerPoint], HTML: ['html', makeHTML], 图片: ['zip', makeImages] };
    const [extension, render] = formats[format] || formats.PowerPoint;
    const data = await render(deck);
    const address = URL.createObjectURL(data);
    const anchor = document.createElement('a');
    anchor.href = address;
    anchor.download = name + '.' + extension;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(address), 30000);
  }

  return { createId, read, save, makeSlides, inspectTemplate, storeFile, readFile, removeFile, officialTheme, darkTemplates, makePowerPoint, download };
})();
