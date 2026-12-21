(() => {
  const core = '<i></i><i></i><i></i><i></i><b></b>';
  const box = document.createElement('div');
  box.id = 'gdReactor';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<div class="gdr-floor"></div><div class="gdr gdr-a">${core}</div><div class="gdr gdr-b">${core}</div>`;
  document.body.prepend(box);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  addEventListener('pointermove', e => {
    box.style.setProperty('--px', (e.clientX / innerWidth - .5) * 22 + 'deg');
    box.style.setProperty('--py', (.5 - e.clientY / innerHeight) * 16 + 'deg');
  }, { passive: true });
})();
