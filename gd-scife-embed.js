/* Keep full SciFe inside the signed-in workspace while retaining the same
   first-party companion page for its voice, settings and standalone route. */
(() => {
  const frame = () => document.getElementById('scifeWorkspaceFrame');
  const INNER = `
html,html body{background:transparent!important;overflow:hidden!important}
body{font-family:var(--gd-font,inherit)!important}
body::before,body::after,.space-field,.grain-overlay,.center-orb,#app>.topbar,#app>.welcome-hero,.session-heading,.prompt-heading,.prompt-index,.prompt-arrow,.prompt-card-copy>:not(strong),.stage>:not(.companion-footer){display:none!important}
#app#app{display:grid!important;width:100%!important;max-width:none!important;height:100dvh!important;min-height:0!important;margin:0!important;padding:0!important;gap:0 20px!important;grid-template-columns:minmax(0,1fr) 270px!important;grid-template-rows:auto auto minmax(0,1fr) auto!important}
#app#app>*{grid-column:1;min-width:0}
#app#app>#chatQuotaBanner{grid-column:1/-1!important;grid-row:1!important}
#app#app>.chat-wrap{grid-row:2/4!important;height:auto!important;min-height:0!important;overflow:hidden;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
#app#app>.composer{grid-row:4!important;background:transparent!important;padding:12px 0 0!important}
#app#app>#stage3dWrap{grid-column:2!important;grid-row:2!important;margin:0 0 8px!important;perspective:none!important}
#app#app>.quick-row-wrap{grid-column:2!important;grid-row:3/5!important;min-height:0;overflow-y:auto;margin:0}
#app#app .stage,#app#app .companion-footer{position:static!important;height:auto!important;min-height:0!important;margin:0!important;transform:none!important;background:transparent!important;border:0!important;box-shadow:none!important}
#app#app .companion-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 2px!important}
.chat{min-height:0!important;padding:4px 4px 12px!important}
.bubble.assistant{background:transparent!important;border:0!important;box-shadow:none!important}
.bubble.user{background:var(--steel)!important;color:var(--platinum)!important;border:0!important;box-shadow:none!important}
.composer-row{background:transparent!important;border:1px solid var(--steel-hi)!important;border-radius:14px!important;box-shadow:none!important}
.composer-row:focus-within{border-color:var(--bronze)!important}
.send-btn{background:var(--bronze)!important;color:var(--bronze-ink)!important}
.quick-row,.prompt-extras{display:flex!important;flex-direction:column!important;gap:8px!important;margin:0 0 8px!important}
#app#app .quick-chip{width:100%;min-height:0!important;margin:0!important;padding:11px 13px!important;text-align:left;font-size:13px!important;color:var(--platinum)!important;background:transparent!important;border:1px solid var(--steel)!important;border-radius:12px!important;box-shadow:none!important}
#app#app .quick-chip:hover{border-color:var(--bronze)!important}
@media(max-width:760px){
#app#app{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto auto auto minmax(0,1fr) auto!important}
#app#app>#stage3dWrap{grid-column:1!important}
#app#app>.quick-row-wrap{grid-column:1!important;grid-row:3!important;display:flex;gap:8px;overflow-x:auto;margin-bottom:8px}
#app#app>.chat-wrap{grid-row:4!important}
#app#app>.composer{grid-row:5!important}
.quick-row,.prompt-extras{flex-direction:row!important;margin:0!important}
#app#app .quick-chip{width:auto;flex:0 0 auto}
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
