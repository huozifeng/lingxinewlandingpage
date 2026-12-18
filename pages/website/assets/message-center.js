/**
 * 消息中心浮层 — 点击左侧栏「消息通知」打开（锚在左下铃铛上方）
 */
(function () {
  const STYLE = `
.msg-center-backdrop{position:absolute;inset:0;z-index:82;background:rgba(13,13,13,.1);opacity:0;pointer-events:none;transition:opacity .18s}
.msg-center-backdrop.show{opacity:1;pointer-events:auto}
.msg-center-panel{
  position:absolute;left:50px;bottom:72px;top:auto;z-index:83;
  width:392px;max-height:min(540px,calc(100% - 128px));
  background:#fff;border-radius:14px;border:1px solid rgba(13,13,13,.08);
  box-shadow:0 16px 48px rgba(13,13,13,.14),0 0 0 1px rgba(13,13,13,.04);
  display:flex;flex-direction:column;
  opacity:0;pointer-events:none;
  transform:translateY(8px) scale(.98);transform-origin:24px 100%;
  transition:opacity .2s,transform .2s;
}
.msg-center-panel::after{
  content:"";position:absolute;left:22px;bottom:-6px;width:12px;height:12px;
  background:#fff;border-right:1px solid rgba(13,13,13,.08);border-bottom:1px solid rgba(13,13,13,.08);
  transform:rotate(45deg);box-shadow:4px 4px 8px rgba(13,13,13,.04);
}
.msg-center-panel.show{opacity:1;pointer-events:auto;transform:translateY(0) scale(1)}
.msg-center-hd{
  height:48px;padding:0 14px 0 16px;display:flex;align-items:center;justify-content:space-between;
  border-bottom:1px solid rgba(13,13,13,.06);flex-shrink:0;
}
.msg-center-hd h2{margin:0;font-size:15px;font-weight:600;color:#0d0d0d;letter-spacing:.2px}
.msg-center-filter{
  width:30px;height:30px;border-radius:8px;display:grid;place-items:center;color:#737373;
}
.msg-center-filter:hover{background:rgba(13,13,13,.06);color:#333}
.msg-center-filter svg{display:block;width:16px;height:16px}
.msg-center-list{flex:1;min-height:0;overflow:auto;padding:4px 0 6px}
.msg-item{
  padding:12px 14px 12px 16px;display:flex;gap:11px;align-items:flex-start;
  border-bottom:0;text-align:left;width:100%;border-radius:0;
  transition:background .12s;
}
.msg-item:hover{background:rgba(13,13,13,.03)}
.msg-item-ico{
  width:36px;height:36px;border-radius:10px;flex-shrink:0;
  display:grid;place-items:center;
}
.msg-item-ico svg{width:17px;height:17px;display:block}
.msg-item-ico--blue{background:#eef3ff;color:#1f69e0}
.msg-item-ico--violet{background:#f3eeff;color:#6b4fd4}
.msg-item-ico--amber{background:#fff6e8;color:#c47a16}
.msg-item-ico--green{background:#ecfdf3;color:#0d9f5c}
.msg-item-body{flex:1;min-width:0;padding-top:1px}
.msg-item-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:3px}
.msg-item-title{font-size:13px;font-weight:600;color:#0d0d0d;line-height:20px}
.msg-item-time{font-size:11px;color:#a8a8ad;white-space:nowrap;flex-shrink:0;line-height:20px}
.msg-item-desc{
  margin:0;font-size:12px;line-height:19px;color:#595959;
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;
}
.rail1-tool--msg{position:relative}
.rail1-tool--msg.is-active{background:rgba(31,105,224,.1)}
.rail1-tool--msg.is-active img{opacity:1}
`;

  const MESSAGES = [
    {
      tone: 'blue',
      icon: 'spark',
      title: '模型更新通知',
      time: '11-25 10:39',
      desc: '灵犀现已上线 GLM-5.4，在数学、代码、工具调用等场景表现全面提升，欢迎体验'
    },
    {
      tone: 'violet',
      icon: 'palette',
      title: '绘画模型升级通知',
      time: '11-11 12:05',
      desc: '绘画模型升级至 Seedream 4.5。4K 画质，人像一致性也显著提升，欢迎体验'
    },
    {
      tone: 'blue',
      icon: 'spark',
      title: 'Kimi K2.5 上线通知',
      time: '11-06 09:30',
      desc: 'Kimi K2.5 上线，视觉理解与长文档分析能力增强，可在技能与对话中选用'
    },
    {
      tone: 'green',
      icon: 'gift',
      title: '积分已发放',
      time: '10-28 18:02',
      desc: '你参与的活动奖励积分已发放至账户，可在个人中心查看明细与有效期'
    },
    {
      tone: 'amber',
      icon: 'megaphone',
      title: 'WPS 灵犀模型升级至 GLM-4.7',
      time: '10-15 11:20',
      desc: '默认对话模型已升级至 GLM-4.7，复杂推理与办公写作表现更稳定'
    }
  ];

  const ICONS = {
    megaphone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10v4a1 1 0 0 0 1.1 1h1.7l4.2 3.2V5.8L7.8 9H6a1 1 0 0 0-1 1z"/><path d="M14.5 9a4 4 0 0 1 0 6"/><path d="M16.6 6.4a7.5 7.5 0 0 1 0 11.2"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 13.8 9.2 20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8z"/></svg>`,
    palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21a8.5 8.5 0 0 1 0-17c2.5 0 4.2 1.1 5.2 2.5"/><circle cx="8.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
    gift: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="1.2"/><path d="M12 10v10M4 10h16V8.5A1.5 1.5 0 0 0 18.5 7H14l-2 3-2-3H5.5A1.5 1.5 0 0 0 4 8.5z"/><path d="M9.5 7C9 4.5 12 4 12 7M14.5 7c.5-2.5-2.5-3-2.5 0"/></svg>`
  };

  const ICON_FILTER = `<svg viewBox="0 0 16 16" fill="none"><path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/><circle cx="5.25" cy="4.5" r="1.1" stroke="currentColor" stroke-width="1.1" fill="#fff"/><circle cx="10.5" cy="8" r="1.1" stroke="currentColor" stroke-width="1.1" fill="#fff"/><circle cx="7.75" cy="11.5" r="1.1" stroke="currentColor" stroke-width="1.1" fill="#fff"/></svg>`;

  let activeTrigger = null;

  function ensureStyles() {
    if (document.getElementById('msg-center-style')) return;
    const el = document.createElement('style');
    el.id = 'msg-center-style';
    el.textContent = STYLE;
    document.head.appendChild(el);
  }

  function mount(app) {
    if (app.querySelector('.msg-center-panel')) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'msg-center-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    const panel = document.createElement('div');
    panel.className = 'msg-center-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '消息中心');

    const listHtml = MESSAGES.map(
      (m) => `
      <button type="button" class="msg-item">
        <span class="msg-item-ico msg-item-ico--${m.tone}" aria-hidden="true">${ICONS[m.icon] || ICONS.megaphone}</span>
        <span class="msg-item-body">
          <span class="msg-item-row">
            <span class="msg-item-title">${m.title}</span>
            <span class="msg-item-time">${m.time}</span>
          </span>
          <p class="msg-item-desc">${m.desc}</p>
        </span>
      </button>`
    ).join('');

    panel.innerHTML = `
      <div class="msg-center-hd">
        <h2>消息中心</h2>
        <button type="button" class="msg-center-filter" title="筛选" aria-label="筛选">${ICON_FILTER}</button>
      </div>
      <div class="msg-center-list">${listHtml}</div>
    `;

    app.appendChild(backdrop);
    app.appendChild(panel);

    function setTriggerActive(on) {
      activeTrigger?.classList.toggle('is-active', on);
    }

    function close() {
      backdrop.classList.remove('show');
      panel.classList.remove('show');
      backdrop.setAttribute('aria-hidden', 'true');
      setTriggerActive(false);
    }
    function open(trigger) {
      if (trigger) {
        activeTrigger = trigger;
      }
      backdrop.classList.add('show');
      panel.classList.add('show');
      backdrop.setAttribute('aria-hidden', 'false');
      setTriggerActive(true);
    }
    function toggle(trigger) {
      if (panel.classList.contains('show')) close();
      else open(trigger);
    }

    backdrop.addEventListener('click', close);
    panel.querySelector('.msg-center-filter').addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof window.showToast === 'function') window.showToast('筛选');
      else if (typeof window.demoScopeToast === 'function') window.demoScopeToast('筛选');
    });
    panel.addEventListener('click', (e) => e.stopPropagation());
    panel.querySelectorAll('.msg-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.querySelector('.msg-item-title')?.textContent || '消息';
        if (typeof window.showToast === 'function') window.showToast('已打开：' + t);
        close();
      });
    });

    window.MessageCenter = { open, close, toggle };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  }

  function bindTriggers() {
    document.querySelectorAll('.rail1-tool--msg, .rail1-tool[title="消息通知"]').forEach((btn) => {
      if (btn.dataset.msgCenterBound) return;
      btn.dataset.msgCenterBound = '1';
      btn.classList.add('rail1-tool--msg');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const app = document.getElementById('app');
        if (!app) return;
        mount(app);
        window.MessageCenter.toggle(btn);
      });
    });
  }

  ensureStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindTriggers);
  } else {
    bindTriggers();
  }
})();