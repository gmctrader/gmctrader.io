(() => {
  if (document.getElementById('gdReactor')) return;
  const core = '<i></i><i></i><i></i><i></i><b></b>';
  const box = document.createElement('div');
  box.id = 'gdReactor';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<div class="gdr-photo"></div><div class="gdr-stars"></div><div class="gdr-floor"></div><div class="gdr gdr-a">${core}</div><div class="gdr gdr-b">${core}</div><div class="gdr gdr-c">${core}</div>`;
  document.body.prepend(box);
  const paint = () => { let v = null; try { v = localStorage.getItem('gd_bg_image'); } catch (e) {} box.firstChild.style.backgroundImage = v ? `url("${v}")` : ''; };
  paint(); addEventListener('gd:bg', paint); addEventListener('storage', paint);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0;
  addEventListener('pointermove', e => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      box.style.setProperty('--px', (e.clientX / innerWidth - .5) * 24 + 'deg');
      box.style.setProperty('--py', (.5 - e.clientY / innerHeight) * 18 + 'deg');
    });
  }, { passive: true });
})();
