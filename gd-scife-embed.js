/* Keep full SciFe inside the signed-in workspace while retaining the same
   first-party companion page for its voice, settings and standalone route. */
(() => {
  const frame = () => document.getElementById('scifeWorkspaceFrame');
  // SciFe is its own full-screen page: lift the view out of the portal layout.
  const view = document.getElementById('view-scife');
  if (view) document.body.appendChild(view);
  const INNER = `
html:root:root,html:root:root body{margin:0!important;background:linear-gradient(var(--panel-solid,#121614),var(--panel-solid,#121614)),var(--bg,#0f1210)!important}
body{font-family:var(--gd-font,inherit)!important}
#gdReactor,#gdxBg,body::before,body::after,.space-field,.grain-overlay,.center-orb,#app>.welcome-hero,.session-heading,.prompt-heading,.prompt-index,.prompt-arrow,.prompt-card-copy>:not(strong),.prompt-extras>span,.prompt-link>span,.stage>:not(.companion-footer){display:none!important}
#app#app:not([style*="display: none"]){display:grid!important;grid-template-columns:270px minmax(0,1fr)!important;grid-template-rows:64px auto minmax(0,1fr) auto!important;width:100%!important;max-width:none!important;height:100dvh!important;min-height:0!important;margin:0!important;padding:0!important;gap:0!important}
#app#app>*{width:auto!important;max-width:none!important;min-width:0;margin:0!important;box-sizing:border-box;position:relative!important;transform:none!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
#app#app>.topbar{display:flex!important;grid-column:1/-1;grid-row:1;align-items:center;justify-content:space-between;padding:0 20px!important;border-bottom:1px solid var(--steel)!important}
.topbar .back{display:inline-flex!important}
#app#app>#stage3dWrap{grid-column:1;grid-row:2;padding:16px!important;border-right:1px solid var(--steel)!important}
#app#app>.quick-row-wrap{grid-column:1;grid-row:3/5;display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;justify-content:flex-start!important;align-items:stretch!important;gap:2px!important;height:auto!important;min-height:0!important;overflow-y:auto;padding:0 12px 16px!important;border-right:1px solid var(--steel)!important}
#app#app>#chatQuotaBanner{grid-column:2;grid-row:2}
#app#app>.chat-wrap{grid-column:2;grid-row:3;display:flex;flex-direction:column;height:auto!important;min-height:0!important;overflow:hidden;padding:0 max(20px,calc(50% - 380px))!important}
#app#app>.composer{grid-column:2;grid-row:4;padding:0 max(20px,calc(50% - 380px)) 22px!important}
#app#app .stage,#app#app .companion-footer{position:static!important;height:auto!important;min-height:0!important;margin:0!important;padding:0!important;transform:none!important;background:transparent!important;border:0!important;box-shadow:none!important}
#app#app .companion-footer{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.quick-row,.prompt-extras{display:contents!important}
#app#app .quick-chip{display:flex!important;flex:0 0 auto!important;width:100%!important;height:auto!important;min-height:0!important;aspect-ratio:auto!important;margin:0!important;padding:11px 12px!important;justify-content:flex-start!important;text-align:left;font-size:13.5px!important;color:var(--platinum)!important;background:transparent!important;border:0!important;border-radius:10px!important;box-shadow:none!important}
#app#app .quick-chip:hover,#app#app .quick-chip:focus-visible{background:var(--steel)!important}
#app#app .chat{flex:1;min-height:0!important;padding:32px 0 16px!important;gap:18px!important}
html:root:root #chatLog#chatLog .bubble:not(.user){max-width:68ch!important;padding:0!important;font-size:15.5px!important;line-height:1.65!important;background:none!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
#chatLog .bubble:not(.user)::before,#chatLog .bubble:not(.user)::after{display:none!important}
html:root:root #chatLog#chatLog>.bubble:not(.user):first-child{font-size:21px!important;line-height:1.5!important}
.bubble.user{background:var(--steel)!important;color:var(--platinum)!important;border:0!important;box-shadow:none!important}
.composer-row{background:rgba(127,127,127,.09)!important;border:1px solid var(--steel-hi)!important;border-radius:16px!important;padding:7px!important;box-shadow:none!important}
.composer-row:focus-within{border-color:var(--bronze)!important}
.composer-row>*:not(.send-btn),html:root:root #textInput#textInput{background:transparent!important;border-color:transparent!important;box-shadow:none!important;outline:0!important}
.send-btn{background:var(--bronze)!important;color:var(--bronze-ink)!important}
@media(max-width:760px){
#app#app:not([style*="display: none"]){grid-template-columns:minmax(0,1fr)!important;grid-template-rows:56px auto auto minmax(0,1fr) auto auto!important}
#app#app>#stage3dWrap{grid-row:2;border-right:0!important;padding:8px 16px!important}
#app#app>#chatQuotaBanner{grid-column:1;grid-row:3}
#app#app>.chat-wrap{grid-column:1;grid-row:4}
#app#app>.quick-row-wrap{grid-row:5;flex-direction:row!important;overflow-x:auto;border-right:0!important;padding:0 12px 8px!important}
#app#app .quick-chip{width:auto!important;border:1px solid var(--steel-hi)!important}
#app#app>.composer{grid-column:1;grid-row:6;padding:0 12px 12px!important}
}`;
  const POLISH = `
:root{--sf-orb:linear-gradient(145deg,#f3ad80 0%,#9fc3ee 62%,#5f86b8 100%)}
#app#app:not([style*="display: none"]){grid-template-columns:300px minmax(0,1fr)!important}
#app#app>.topbar .title{font-size:22px!important;letter-spacing:-.02em}
.topbar .back,.topbar .icon-btn{display:inline-flex!important;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%!important;border:1px solid var(--steel-hi)!important;background:transparent!important}
.topbar .back:hover,.topbar .icon-btn:hover{background:var(--steel)!important}
.topbar-icons{display:flex;gap:10px}
#app#app>#stage3dWrap,#app#app>.quick-row-wrap{background:rgba(255,255,255,.022)!important}
#app#app .quick-chip{padding:12px 14px!important;line-height:1.35}
#app#app .prompt-card-copy{display:flex!important;flex-direction:column;gap:3px}
#app#app .prompt-card-copy>:not(strong){display:block!important;font-size:12px!important;font-weight:400!important;color:var(--slate)!important;white-space:normal}
#app#app .prompt-extras>button:first-of-type{margin-top:18px!important}
.chat{scrollbar-width:thin}
html:root:root #chatLog#chatLog .bubble:not(.user){position:relative;padding:1px 0 1px 40px!important}
html:root:root #chatLog#chatLog .bubble:not(.user)::before{content:""!important;display:block!important;position:absolute;left:0;top:2px;width:24px;height:24px;border-radius:50%;background:var(--sf-orb)}
html:root:root #chatLog#chatLog .bubble.user{max-width:75%!important;padding:11px 16px!important;border-radius:18px 18px 5px 18px!important}
#chatLog#chatLog.sf-fresh{justify-content:center!important}
html:root:root #chatLog#chatLog.sf-fresh>.bubble:not(.user):first-child{align-self:center!important;text-align:center;max-width:32em!important;padding:0!important;font-size:22px!important;line-height:1.5!important}
html:root:root #chatLog#chatLog.sf-fresh>.bubble:not(.user):first-child::before{position:static;width:84px;height:84px;margin:0 auto 28px;box-shadow:0 0 60px rgba(159,195,238,.35);animation:sfBreathe 5s ease-in-out infinite}
@keyframes sfBreathe{50%{transform:scale(1.06);box-shadow:0 0 90px rgba(243,173,128,.38)}}
#app#app .composer-row{padding:9px!important;border-radius:20px!important;background:rgba(255,255,255,.045)!important;box-shadow:0 14px 40px rgba(0,0,0,.35)!important}
#app#app .composer-row:focus-within{border-color:#9fc3ee!important;box-shadow:0 0 0 3px rgba(159,195,238,.16),0 14px 40px rgba(0,0,0,.35)!important}
#app#app .send-btn{background:var(--sf-orb)!important;color:#0f1210!important;border-radius:14px!important}
#app#app .send-btn:disabled{background:var(--steel)!important;color:var(--slate)!important}
@media(max-width:760px){
#app#app:not([style*="display: none"]){grid-template-columns:minmax(0,1fr)!important}
#app#app>#stage3dWrap,#app#app>.quick-row-wrap{background:transparent!important}
#app#app .prompt-card-copy>:not(strong){display:none!important}
#app#app .prompt-extras>button:first-of-type{margin-top:0!important}
html:root:root #chatLog#chatLog.sf-fresh>.bubble:not(.user):first-child{font-size:18px!important}
html:root:root #chatLog#chatLog.sf-fresh>.bubble:not(.user):first-child::before{width:60px;height:60px;margin-bottom:18px}
}
@media(prefers-reduced-motion:reduce){html:root:root #chatLog#chatLog .bubble::before{animation:none!important}}
html:root:root #chatLog#chatLog .bubble:not(.user){align-self:flex-start!important;text-align:left;color:var(--platinum)!important}
#app#app>.topbar{border-radius:0!important}
#app#app>.topbar .back{font-size:0!important;text-decoration:none;flex:none}
#app#app>.topbar .back>*{display:none!important}
#app#app>.topbar .back::before{content:none!important}
#app#app>.topbar .back::after{content:"←";font-size:20px;color:var(--platinum)}
#app#app>.topbar .back{width:64px!important;height:44px!important;border:0!important;border-radius:12px!important}
#app#app>.topbar .back::after{content:""!important;width:60px;height:38px;background:url(/gd-logo-mark.png) center/contain no-repeat}`;
  const VARS = ['bg','panel','panel-solid','steel','steel-hi','platinum','slate','slate-dim','bronze','bronze-bright','bronze-dim','bronze-ink','gold','gold-bright','win','loss'];
  function blend(target) {
    try {
      const doc = target.contentDocument, root = doc.documentElement;
      const style = doc.createElement('style');
      style.textContent = INNER + POLISH;
      // Welcome layout until the first message is sent.
      const log = doc.getElementById('chatLog');
      if (log) {
        const mark = () => log.classList.toggle('sf-fresh', !log.querySelector('.bubble.user'));
        mark();
        new MutationObserver(mark).observe(log, { childList: true, subtree: true });
      }
      doc.body.appendChild(style);
      doc.querySelector('#app .topbar .back')?.addEventListener('click', e => {
        e.preventDefault(); e.stopImmediatePropagation();
        document.querySelector('.side-navbtn[data-view="dashboard"]')?.click();
      }, true);
      const sync = () => {
        const css = getComputedStyle(document.body);
        VARS.forEach(v => { const val = css.getPropertyValue('--' + v).trim(); if (val) root.style.setProperty('--' + v, val); });
        root.style.setProperty('--gd-font', getComputedStyle(document.body).fontFamily);
        const theme = document.documentElement.getAttribute('data-theme');
        if (theme && root.getAttribute('data-theme') !== theme) root.setAttribute('data-theme', theme);
        root.style.colorScheme = getComputedStyle(document.documentElement).colorScheme;
      };
      sync();
      const watch = new MutationObserver(sync);
      [document.documentElement, document.body].forEach(el => watch.observe(el, { attributes: true }));
    } catch (e) { console.warn('SciFe theme blend failed', e); }
  }
  window.scifeAction = name => { try { frame()?.contentWindow[name]?.(); } catch (_) {} };
  function openSciFeWorkspace() {
    const target = frame();
    if (!target) return;
    if (!target.getAttribute('src')) {
      const route = location.protocol === 'https:' ? 'companion' : 'scife.html';
      target.addEventListener('load', () => {
        blend(target);
        document.getElementById('scifeEmbedShell')?.classList.add('ready');
        if (!document.getElementById('view-scife')?.classList.contains('active')) return;
        setTimeout(() => { try { target.contentWindow.document.getElementById('textInput')?.focus({ preventScroll: true }); } catch (_) {} }, 150);
      }, { once: true });
      target.src = `${route}?full=1&embedded=1`;
    } else setTimeout(() => { try { target.contentWindow.document.getElementById('textInput')?.focus({ preventScroll: true }); } catch (_) {} }, 50);
  }
  window.openSciFeWorkspace = openSciFeWorkspace;
  window.pauseSciFeWorkspace = function () { try { frame()?.contentWindow.pauseSciFeForNavigation?.(); } catch (_) {} };
})();
