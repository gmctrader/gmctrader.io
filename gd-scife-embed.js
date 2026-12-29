/* Keep full SciFe inside the signed-in workspace while retaining the same
   first-party companion page for its voice, settings and standalone route. */
(() => {
  const frame = () => document.getElementById('scifeWorkspaceFrame');
  const INNER = `
html:root:root,html:root:root body{background:transparent!important}
body{font-family:var(--gd-font,inherit)!important}
#gdReactor,#gdxBg,body::before,body::after,.space-field,.grain-overlay,.center-orb,#app>.topbar,#app>.welcome-hero,.session-heading,.prompt-heading,.prompt-index,.prompt-arrow,.prompt-card-copy>:not(strong),.prompt-extras>span,.prompt-link>span,.stage>:not(.companion-footer){display:none!important}
#app#app:not([style*="display: none"]){display:flex!important;flex-direction:column!important;width:100%!important;max-width:none!important;height:100dvh!important;min-height:0!important;margin:0!important;padding:0!important;gap:0!important}
#app#app>*{width:100%!important;max-width:820px!important;margin:0 auto!important;padding:0 20px!important;box-sizing:border-box;flex:0 0 auto;min-width:0;position:relative!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
#app#app>#stage3dWrap{order:1;max-width:none!important;padding:12px 20px!important;border-bottom:1px solid var(--steel)!important;perspective:none!important}
#app#app>#chatQuotaBanner{order:2}
#app#app>.chat-wrap{order:3;flex:1 1 0!important;height:auto!important;min-height:0!important;overflow:hidden}
#app#app>.quick-row-wrap{order:4;display:flex;flex-wrap:wrap;gap:8px;padding-bottom:12px!important}
#app#app>.composer{order:5;padding-bottom:18px!important}
#app#app .stage,#app#app .companion-footer{position:static!important;height:auto!important;min-height:0!important;margin:0!important;transform:none!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
#app#app .companion-footer{display:flex;align-items:center;justify-content:space-between;gap:8px}
.chat{min-height:0!important;padding:24px 0 16px!important;gap:18px!important}
.bubble.assistant{max-width:68ch!important;padding:0!important;font-size:15.5px!important;line-height:1.65!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
.chat>.bubble.assistant:only-child{margin:auto 0!important;font-size:24px!important;line-height:1.45!important;max-width:30em!important;letter-spacing:-.01em}
.bubble.user{background:var(--steel)!important;color:var(--platinum)!important;border:0!important;box-shadow:none!important}
.quick-row,.prompt-extras{display:contents!important}
#app#app .quick-chip{display:inline-flex!important;width:auto!important;min-height:0!important;margin:0!important;padding:8px 14px!important;font-size:13px!important;color:var(--platinum)!important;background:transparent!important;border:1px solid var(--steel-hi)!important;border-radius:999px!important;box-shadow:none!important}
#app#app .quick-chip:hover{border-color:var(--bronze)!important}
.composer-row{background:rgba(127,127,127,.09)!important;border:1px solid var(--steel-hi)!important;border-radius:999px!important;padding:6px!important;box-shadow:none!important}
.composer-row:focus-within{border-color:var(--bronze)!important}
.composer-row>*:not(.send-btn){background:transparent!important;border-color:transparent!important;box-shadow:none!important;outline:0!important}
.send-btn{background:var(--bronze)!important;color:var(--bronze-ink)!important;border-radius:999px!important}
@media(max-width:760px){
#app#app>.quick-row-wrap{flex-wrap:nowrap;overflow-x:auto}
#app#app .quick-chip{flex:0 0 auto}
.chat>.bubble.assistant:only-child{font-size:19px!important}
}`;
  const VARS = ['bg','panel','panel-solid','steel','steel-hi','platinum','slate','slate-dim','bronze','bronze-bright','bronze-dim','bronze-ink','gold','gold-bright','win','loss'];
  function blend(target) {
    try {
      const doc = target.contentDocument, root = doc.documentElement;
      const style = doc.createElement('style');
      style.textContent = INNER;
      doc.body.appendChild(style);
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
