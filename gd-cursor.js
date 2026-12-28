(() => {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.getElementById('appShell')) return;
  const ring = document.createElement('span');
  const core = document.createElement('span');
  document.documentElement.classList.add('gd-cursor-ready');
  ring.className = 'gd-cursor-ring';
  core.className = 'gd-cursor-core';
  ring.setAttribute('aria-hidden', 'true');
  core.setAttribute('aria-hidden', 'true');
  document.body.append(ring, core);

  let raf = 0;
  let x = -100, y = -100;
  let active = false;
  const move = event => {
    x = event.clientX;
    y = event.clientY;
    if (!active) {
      active = true;
      ring.classList.add('is-visible');
      core.classList.add('is-visible');
    }
    if (raf) return;
    raf = requestAnimationFrame(() => {
      ring.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      core.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      raf = 0;
    });
  };
  document.addEventListener('pointermove', move, {passive:true});
  document.addEventListener('pointerdown', () => document.documentElement.classList.add('gd-cursor-down'));
  document.addEventListener('pointerup', () => document.documentElement.classList.remove('gd-cursor-down'));
  document.addEventListener('pointerover', event => {
    const target = event.target.closest('a,button,[role="button"],input,select,textarea,[tabindex]:not([tabindex="-1"])');
    document.documentElement.classList.toggle('gd-cursor-action', !!target);
  });
  document.addEventListener('pointerout', event => {
    if (event.relatedTarget && event.relatedTarget.closest?.('a,button,[role="button"],input,select,textarea,[tabindex]:not([tabindex="-1"])')) return;
    document.documentElement.classList.remove('gd-cursor-action');
  });
  document.addEventListener('mouseleave', () => {
    ring.classList.remove('is-visible');
    core.classList.remove('is-visible');
    active = false;
  });
  document.addEventListener('mouseenter', () => {
    if (active) { ring.classList.add('is-visible'); core.classList.add('is-visible'); }
  });
})();
