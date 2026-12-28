/* Ghost Discipline — colour packages and glass control for the workspace.
   Each package: two main colours (a, b) and one finishing colour (f). The choice is saved on this device.
   The light theme is left as it is. */
(() => {
  const d = document, root = d.documentElement, KEY = 'gd_colors';
  const PACKS = [
    { id: 'emerald',  name: 'Emerald Noir',   a: '#3ecf9b', b: '#1f7a5c', f: '#e9d3a0' },
    { id: 'gold',     name: 'Obsidian Gold',  a: '#d9b25a', b: '#8c6a2c', f: '#f6ead0' },
    { id: 'burgundy', name: 'Burgundy Rose',  a: '#d9778a', b: '#8a2f4b', f: '#f3d0ae' },
    { id: 'plum',     name: 'Royal Plum',     a: '#b191e8', b: '#6a3d93', f: '#efc3cf' },
    { id: 'graphite', name: 'Graphite Silver',a: '#cfd4db', b: '#6b727d', f: '#d9b98a' },
    { id: 'copper',   name: 'Copper Forest',  a: '#d98b5b', b: '#2f6b55', f: '#f2dfc2' }
  ];
  const DEFAULTS = { pack: 'emerald', hue: 0, clear: 25, glass: false };
  let S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  // hex -> [h,s,l], so the hue slider can turn all three colours together.
  const hsl = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, c = max - min;
    if (!c) return [0, 0, l];
    const h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
    return [h * 60, c / (1 - Math.abs(2 * l - 1)), l];
  };
  const rgb = (h, s, l) => {
    const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return [f(0), f(8), f(4)];
  };
  const turn = (hex, l, s) => { const c = hsl(hex); return rgb((c[0] + Number(S.hue) + 360) % 360, s ?? c[1], l ?? c[2]); };
  const css = v => `rgb(${v.join(',')})`;

  function apply() {
    const p = PACKS.find(x => x.id === S.pack) || PACKS[0];
    const a = turn(p.a), b = turn(p.b), f = turn(p.f);
    const dim = turn(p.b, .17), ink = turn(p.b, .07), bg = turn(p.b, .022, .3), surface = turn(p.b, .075, Math.min(hsl(p.b)[1], .28));
    const glass = !!S.glass;
    const vars = {
      '--gdc-a': css(a), '--gdc-b': css(b), '--gdc-f': css(f), '--gdc-rgb': a.join(','), '--gdc-rgb-b': b.join(','),
      '--gdc-bg': css(bg), '--gdc-surface': surface.join(','),
      '--gdc-alpha': String(glass ? .05 : +(.96 - .8 * S.clear / 100).toFixed(2)),
      '--bronze-bright': css(a), '--bronze': css(b), '--bronze-dim': css(dim), '--bronze-ink': css(ink),
      '--mint': css(a), '--mint-deep': css(b), '--teal': css(a), '--teal-dim': css(dim), '--teal-ink': css(ink),
      '--neon-cyan': css(a), '--neon-purple': css(f), '--violet': css(f), '--equity-accent': css(a), '--accent-2': css(f),
      '--gold': css(f), '--gold-bright': css(f), '--void': css(bg), '--bg': css(bg),
      '--cosmic-violet': css(a), '--cosmic-blue': css(a), '--gdx-teal': a.join(','), '--gdx-indigo': b.join(',')
    };
    const light = root.getAttribute('data-theme') === 'light';
    for (const [k, v] of Object.entries(vars)) {
      if (light) root.style.removeProperty(k);
      else if (root.style.getPropertyValue(k) !== v) root.style.setProperty(k, v, 'important');
    }
    if (light) { root.removeAttribute('data-gdc'); root.removeAttribute('data-gdc-glass'); }
    else { root.setAttribute('data-gdc', p.id); root.toggleAttribute('data-gdc-glass', glass); }
    window.GD_PAL = light ? null : { a, b: turn(p.f, .55) };
  }

  const R = 'html[data-gdc]';
  const H = R + ':not(#_a):not(#_b):not(#_c)'; // stronger, to beat the nav's own !important rules
  const style = d.createElement('style');
  style.textContent = `
${R}, ${R} body{background-color:var(--gdc-bg)!important}
${R} body{background-image:none!important}
${R} #gdReactor{background:var(--gdc-bg)!important}
${R} #gdReactor:not(:has(.gdr-photo[style*="url"]))::after{content:"";position:absolute;inset:0;background:var(--gdc-a);mix-blend-mode:color}
${R}${R.slice(4)} #appShell#appShell :is(.card,.hero-stat,.auth-card){background:linear-gradient(150deg,rgba(var(--gdc-rgb),.07),transparent 45%),rgba(var(--gdc-surface),var(--gdc-alpha))!important;border-color:rgba(var(--gdc-rgb),.22)!important}
${R} :is(.modal,.desktop-nav-menu){background:rgba(var(--gdc-surface),.96)!important}
${R}[data-gdc-glass] #appShell#appShell#appShell :is(.card,.hero-stat){-webkit-backdrop-filter:blur(18px) saturate(160%)!important;backdrop-filter:blur(18px) saturate(160%)!important;border:1px solid rgba(255,255,255,.22)!important;box-shadow:inset 0 1px rgba(255,255,255,.28),0 24px 60px -34px #000!important}
${R} .gdl-item.on svg{color:var(--gdc-a)!important;filter:none}
${R} :is(.gdl-log,.scife-fab){background:linear-gradient(135deg,var(--gdc-f),var(--gdc-a) 55%,var(--gdc-b))!important;color:#0b0d0c!important}
/* Navigation: desktop capsule, its tray and "More" sheet, phone top and bottom bars, side drawer. */
${H}{--gdc-nav:linear-gradient(180deg,rgba(var(--gdc-rgb),.24),rgba(var(--gdc-rgb-b),.16) 55%,rgba(var(--gdc-rgb-b),.26)),rgba(var(--gdc-surface),.84)}
${H}:not([data-gdc-glass]) .tab-bar{--gdc-nav:linear-gradient(180deg,rgba(var(--gdc-rgb),.24),rgba(var(--gdc-rgb-b),.2)),rgba(var(--gdc-surface),.95)}
${H}[data-gdc-glass]{--gdc-nav:linear-gradient(180deg,rgba(var(--gdc-rgb),.2),rgba(var(--gdc-rgb-b),.1) 55%,rgba(var(--gdc-rgb-b),.2)),rgba(var(--gdc-surface),.4)}
${H} #gdlNav#gdlNav :is(#gdlGlass,#gdlTray),${H} #gdlSheet#gdlSheet,
${H}.gdl-on #desktopNav#desktopNav .desktop-nav-brand,
${H}:not(.gdl-on) #desktopNav#desktopNav,
${H} :is(.mobile-topbar,.tab-bar),
${H} #appShell#appShell>.sidebar,
${H} .plan-badge,${H} .plan-badge-mobile{background:var(--gdc-nav)!important;border-color:rgba(var(--gdc-rgb),.34)!important}
${H} #gdlNav#gdlNav #gdlLens{background:radial-gradient(130% 100% at 28% 0%,rgba(255,255,255,.24),rgba(var(--gdc-rgb),.18) 55%),rgba(var(--gdc-rgb),.16)!important;border-color:rgba(var(--gdc-rgb),.75)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 10px 22px -12px rgba(0,0,0,.7),0 0 16px -6px rgba(var(--gdc-rgb),.6)!important}
${H} #gdlNav#gdlNav .gdl-item.on svg,${H} :is(#gdlNav,#gdlSheet) :is(.gdl-chip,.gdl-row).on :is(svg,.gdl-ico){color:var(--gdc-a)!important;filter:none}
${H} :is(#gdlNav,#gdlSheet) :is(.gdl-chip,.gdl-row).on{background:rgba(var(--gdc-rgb),.2)!important;box-shadow:inset 0 0 0 1px rgba(var(--gdc-rgb),.42)!important}
${H} :is(.gdl-item,.gdl-chip,.gdl-row,.gdl-log,.gdl-head button):focus-visible{outline-color:var(--gdc-a)!important}
${H} :is(.tab-btn,.side-navbtn).active{color:#fff!important;background:rgba(var(--gdc-rgb),.2)!important;border-color:var(--gdc-a)!important}
${H} :is(.tab-btn,.side-navbtn).active svg{color:var(--gdc-a)!important}
#gdcBtn{position:fixed;left:20px;bottom:20px;z-index:998;width:46px;height:46px;border-radius:50%;cursor:pointer;border:2px solid rgba(255,255,255,.5);background:conic-gradient(var(--gdc-a) 0 33%,var(--gdc-b) 0 66%,var(--gdc-f) 0);box-shadow:0 10px 28px -10px #000}
#gdcPanel{position:fixed;left:20px;bottom:76px;z-index:3001;width:min(300px,calc(100vw - 40px));max-height:calc(100dvh - 110px);overflow:auto;padding:18px;border-radius:18px;border:1px solid rgba(255,255,255,.14);background:#0e100f;color:#f2f4f3;font:13px/1.4 system-ui,sans-serif;box-shadow:0 30px 70px -20px #000}
#gdcPanel[hidden]{display:none}
#gdcPanel h3{margin:0 0 12px;font-size:14px}
#gdcPanel .gdc-packs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#gdcPanel .gdc-pack{cursor:pointer;text-align:left;padding:9px;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;font:11.5px system-ui,sans-serif}
#gdcPanel .gdc-pack[aria-pressed=true]{border-color:#fff;background:rgba(255,255,255,.08)}
#gdcPanel .gdc-pack i{display:inline-block;width:16px;height:16px;border-radius:50%;margin:0 -3px 6px 0}
#gdcPanel .gdc-pack span{display:block}
#gdcPanel label{display:block;margin-top:14px}
#gdcPanel input[type=range]{width:100%;accent-color:var(--gdc-a,#3ecf9b)}
#gdcPanel .gdc-check{display:flex;gap:8px;align-items:center;cursor:pointer}
#gdcPanel .gdc-reset{margin-top:14px;width:100%;padding:8px;border-radius:9px;border:1px solid rgba(255,255,255,.15);background:transparent;color:inherit;cursor:pointer}
body.gd-sidebar-open #gdcBtn{display:none}
@media(max-width:900px){#gdcBtn{left:14px;bottom:calc(88px + env(safe-area-inset-bottom));width:40px;height:40px}#gdcPanel{left:14px;bottom:calc(136px + env(safe-area-inset-bottom));max-height:calc(100dvh - 170px)}}`;
  d.head.appendChild(style);

  const btn = d.createElement('button');
  btn.id = 'gdcBtn'; btn.type = 'button'; btn.title = 'Colours and glass';
  btn.setAttribute('aria-label', 'Colours and glass'); btn.setAttribute('aria-expanded', 'false');
  const panel = d.createElement('div');
  panel.id = 'gdcPanel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Colours and glass');
  panel.innerHTML = '<h3>Colour package</h3><div class="gdc-packs">' +
    PACKS.map(p => `<button type="button" class="gdc-pack" data-pack="${p.id}"><i style="background:${p.a}"></i><i style="background:${p.b}"></i><i style="background:${p.f}"></i><span>${p.name}</span></button>`).join('') +
    '</div><label>Fine-tune colour<input type="range" data-k="hue" min="-180" max="180" step="5"></label>' +
    '<label>Glass clearness<input type="range" data-k="clear" min="0" max="100" step="5"></label>' +
    '<label class="gdc-check"><input type="checkbox" data-k="glass">Full glass</label>' +
    '<button type="button" class="gdc-reset">Reset</button>';

  function sync() {
    panel.querySelectorAll('.gdc-pack').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.pack === S.pack)));
    panel.querySelector('[data-k=hue]').value = S.hue;
    panel.querySelector('[data-k=clear]').value = S.clear;
    panel.querySelector('[data-k=clear]').disabled = !!S.glass;
    panel.querySelector('[data-k=glass]').checked = !!S.glass;
  }
  const update = () => { save(); apply(); sync(); };
  const open = show => { panel.hidden = !show; btn.setAttribute('aria-expanded', String(show)); };
  btn.addEventListener('click', () => open(panel.hidden));
  panel.addEventListener('click', e => {
    const pick = e.target.closest('.gdc-pack');
    if (pick) { S.pack = pick.dataset.pack; S.hue = 0; update(); }
    if (e.target.closest('.gdc-reset')) { S = Object.assign({}, DEFAULTS); update(); }
  });
  panel.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    S[k] = k === 'glass' ? e.target.checked : Number(e.target.value); update();
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  d.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn) open(false); });

  d.body.append(btn, panel);
  apply(); sync();
  // Theme switches and Portal Studio write the same variables; put the chosen package back.
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-theme', 'style'] });
})();
