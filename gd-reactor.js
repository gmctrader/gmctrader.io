(() => {
  if (document.getElementById('gdReactor')) return;
  const core = '<i></i><i></i><i></i><i></i><b></b>';
  const box = document.createElement('div');
  box.id = 'gdReactor';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<div class="gdr-photo"></div><div class="gdr-stars"></div><div class="gdr-floor"></div><div class="gdr gdr-a">${core}</div><div class="gdr gdr-b">${core}</div><div class="gdr gdr-c">${core}</div>`;
  document.body.prepend(box);
  // Three built-in pictures (gd_bg_choice). A picture of the user's own shows only for Elite and up (gd_elite_ok).
  const paint = () => {
    let own = null, choice = null, elite = false;
    try { own = localStorage.getItem('gd_bg_image'); choice = localStorage.getItem('gd_bg_choice'); elite = localStorage.getItem('gd_elite_ok') === '1'; } catch (e) {}
    const mine = elite && own && (!choice || choice === 'own');
    box.dataset.bg = mine ? 'own' : choice === 'orbit' || choice === 'vortex' || choice === 'alpine' ? choice : 'rocket';
    box.firstChild.style.backgroundImage = mine ? `url("${own}")` : '';
  };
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
