/* Keep full SciFe inside the signed-in workspace while retaining the same
   first-party companion page for its voice, settings and standalone route. */
(() => {
  const frame = () => document.getElementById('scifeWorkspaceFrame');
  const INNER = `
html,html body{background:transparent!important}
body::before,body::after,.space-field,.grain-overlay,.center-orb,#app>.topbar{display:none!important}
#app{width:100%!important;max-width:none!important;padding:0!important}
.chat-wrap,.composer-row{background:var(--panel)!important;border:1px solid var(--steel-hi)!important;border-radius:18px!important}
.composer{background:transparent!important}
@media(max-height:720px) and (min-width:761px){#app{grid-template-rows:0 auto minmax(155px,185px) minmax(130px,1fr) 72px!important}}`;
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
