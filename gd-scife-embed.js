/* Keep full SciFe inside the signed-in workspace while retaining the same
   first-party companion page for its voice, settings and standalone route. */
(() => {
  const frame = () => document.getElementById('scifeWorkspaceFrame');
  function openSciFeWorkspace() {
    const target = frame();
    if (!target) return;
    if (!target.getAttribute('src')) {
      const route = location.protocol === 'https:' ? 'companion' : 'scife.html';
      target.addEventListener('load', () => {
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
