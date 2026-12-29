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
html:root:root #chatLog#chatLog .bubble.assistant{max-width:68ch!important;padding:0!important;font-size:15.5px!important;line-height:1.65!important;background:none!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
#chatLog .bubble.assistant::before,#chatLog .bubble.assistant::after{display:none!important}
html:root:root #chatLog#chatLog>.bubble.assistant:first-child{font-size:21px!important;line-height:1.5!important}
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
  const VARS = ['bg','panel','panel-solid','steel','steel-hi','platinum','slate','slate-dim','bronze','bronze-bright','bronze-dim','bronze-ink','gold','gold-bright','win','loss'];
  function blend(target) {
    try {
      const doc = target.contentDocument, root = doc.documentElement;
      const style = doc.createElement('style');
      style.textContent = INNER;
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
