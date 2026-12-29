/* Ghost Discipline — colour packages and glass control for the workspace.
   Each package: two main colours (a, b) and one finishing colour (f).
   The default background picture is recoloured to match; a picture the user adds is left alone. The choice is saved on this device.
   The light theme is left as it is. */
(() => {
  const d = document, root = d.documentElement, KEY = 'gd_colors';
  const PACKS = [
    { id: 'launch',   name: 'Launch Amber',   a: '#f4a85c', b: '#33496e', f: '#ffe6c7', bg: 'rocket' },
    { id: 'aurora',   name: 'Aurora Pink',    a: '#f0559f', b: '#7a3fa8', f: '#ffd3e6', bg: 'alpine' },
    { id: 'orbit',    name: 'Orbit Ice',      a: '#9cc6ee', b: '#2b4c70', f: '#f4a574', bg: 'orbit' },
    { id: 'vortex',   name: 'Crimson Vortex', a: '#f25a6e', b: '#46627c', f: '#d5e6f5', bg: 'vortex' },
    { id: 'emerald',  name: 'Emerald Noir',   a: '#3ecf9b', b: '#1f7a5c', f: '#e9d3a0' },
    { id: 'gold',     name: 'Obsidian Gold',  a: '#d9b25a', b: '#8c6a2c', f: '#f6ead0' },
    { id: 'burgundy', name: 'Burgundy Rose',  a: '#d9778a', b: '#8a2f4b', f: '#f3d0ae' },
    { id: 'plum',     name: 'Royal Plum',     a: '#b191e8', b: '#6a3d93', f: '#efc3cf' },
    { id: 'graphite', name: 'Graphite Silver',a: '#cfd4db', b: '#6b727d', f: '#d9b98a' },
    { id: 'copper',   name: 'Copper Forest',  a: '#d98b5b', b: '#2f6b55', f: '#f2dfc2' },
    { id: 'gray',     name: 'Gray',           a: '#b4b8bd', b: '#666a70', f: '#e4e6e8', photo: 'grayscale(1)' },
    { id: 'white',    name: 'White',          a: '#ffffff', b: '#c4c4c4', f: '#ffffff', photo: 'grayscale(1) brightness(1.35)' },
    { id: 'black',    name: 'Black',          a: '#9a9a9a', b: '#3a3a3a', f: '#dcdcdc', photo: 'grayscale(1) brightness(.5) contrast(1.15)' }
  ];
  const DEFAULTS = { pack: 'launch', hue: 0, clear: 45 };
  let S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  // Background pictures. Each has a matching colour package that shows it in its own colours.
  const BGS = [
    { id: 'orbit',  name: 'Background 1', pack: 'orbit' },
    { id: 'vortex', name: 'Background 2', pack: 'vortex' },
    { id: 'alpine', name: 'Background 3', pack: 'aurora' },
    { id: 'rocket', name: 'Background 4', pack: 'launch' }
  ];
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const isElite = () => { try { return typeof tierAtLeast === 'function' && tierAtLeast('elite'); } catch (e) { return false; } };
  const current = () => { const r = d.getElementById('gdReactor'); return (r && r.dataset.bg) || get('gd_bg_choice') || 'rocket'; };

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
    const dim = turn(p.b, .17), ink = turn(p.b, .07), bg = turn(p.b, .022, Math.min(hsl(p.b)[1], .3)), surface = turn(p.b, .075, Math.min(hsl(p.b)[1], .28));
    const fade = Math.min(1, (100 - S.clear) / 55);
    const alpha = S.clear <= 45 ? .6 - .54 * S.clear / 100 : .357 * fade;
    const vars = {
      '--gdc-a': css(a), '--gdc-b': css(b), '--gdc-f': css(f), '--gdc-rgb': a.join(','), '--gdc-rgb-b': b.join(','),
      '--gdc-bg': css(bg), '--gdc-surface': surface.join(','),
      // Up to the default (45) the look is unchanged; above it, tint, sheen and blur fade out to fully clear.
      '--gdc-alpha': (p.id === 'white' ? Math.min(.1, alpha) : alpha).toFixed(3),
      '--gdc-blur': (18 * fade).toFixed(1) + 'px', '--gdc-sheen': (.1 * fade).toFixed(3), '--gdc-navfill': (.42 * fade).toFixed(3),
      '--gdc-veil': p.id === 'white' ? '255,255,255' : surface.join(','),
      '--gdc-photo': p.photo || 'none', '--gdc-tint': p.bg === current() && !Number(S.hue) || p.photo ? 'transparent' : css(a),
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
    if (light) { root.removeAttribute('data-gdc'); }
    else { root.setAttribute('data-gdc', p.id); }
    window.GD_PAL = light ? null : { a, b: turn(p.f, .55) };
  }

  const R = 'html[data-gdc]';
  const H = R + ':not(#_a):not(#_b):not(#_c)'; // stronger, to beat the nav's own !important rules
  const PANELS = '.card,.hero-stat,.auth-card,.eq-stat,.rc-stat,.eq-dark-card,.package-card,.pf-archive-card,.gd-load-data-card,.gate-card,.journey-rank-panel,.empty-state,.team-card-row,.pe-card,.remember-box,.watch-custom-box,.sig-card,.provider-card,.sig-console-card,.sig-result-card,.prompt-card,.settings-pane,.composer,.overview-filter-menu,.market-watch-config,.market-watch-group';
  const style = d.createElement('style');
  style.textContent = `
${R}, ${R} body{background-color:var(--gdc-bg)!important}
${R} body{background-image:none!important}
${R} body::before{display:none!important}
${R} #gdReactor{background:var(--gdc-bg)!important}
${R} #gdReactor .gdr-photo:not([style*="url"]){filter:var(--gdc-photo)}
${R} #gdReactor:not(:has(.gdr-photo[style*="url"]))::after{content:"";position:absolute;inset:0;z-index:2;background:var(--gdc-tint);mix-blend-mode:color}
/* Every panel is glass. */
${H} :is(${PANELS}){background:linear-gradient(150deg,rgba(var(--gdc-rgb),var(--gdc-sheen)),transparent 50%),rgba(var(--gdc-veil),var(--gdc-alpha))!important;border:1px solid rgba(255,255,255,.2)!important;-webkit-backdrop-filter:blur(var(--gdc-blur))!important;backdrop-filter:blur(var(--gdc-blur))!important;box-shadow:inset 0 1px rgba(255,255,255,.24),0 24px 60px -34px #000!important}
${H} :is(.plan,.feature,.method-card,.preview-card,.composer-row,.chat-wrap,.pe-tile,.btn-ghost,.btn-quiet,.icon-btn,.quick-chip,input,select,textarea){-webkit-backdrop-filter:blur(var(--gdc-blur))!important;backdrop-filter:blur(var(--gdc-blur))!important}
${H} #appShell#appShell .equity-wrap{background:rgba(var(--gdc-surface),.45)!important;border:1px solid rgba(255,255,255,.16)!important}
/* A held animation on the page wrapper would stop panels blurring the picture. */
${H} #appShell .view.active{animation-fill-mode:backwards!important}
/* 3D layering stops the blur from reaching the picture. */
${H} #appShell :is(.main,.view,.card,.hero-stat){transform-style:flat!important}
/* Brighter small print so it stays readable over the picture. */
${R} #appShell :is(.hero-label,.hero-sub,.page-sub,.equity-sub){color:rgba(255,255,255,.8)!important}
${R} #appShell :is(.card,.hero-stat){text-shadow:0 1px 3px rgba(0,0,0,.6)}
${R} :is(.modal,.desktop-nav-menu){background:rgba(var(--gdc-surface),.96)!important}
${R}[data-gdc-glass] #appShell#appShell#appShell :is(.card,.hero-stat){-webkit-backdrop-filter:blur(var(--gdc-blur))!important;backdrop-filter:blur(var(--gdc-blur))!important;border:1px solid rgba(255,255,255,.22)!important;box-shadow:inset 0 1px rgba(255,255,255,.28),0 24px 60px -34px #000!important}
${R} .gdl-item.on svg{color:var(--gdc-a)!important;filter:none}
${R} :is(.gdl-log,.scife-fab){background:linear-gradient(135deg,var(--gdc-f),var(--gdc-a) 55%,var(--gdc-b))!important;color:#0b0d0c!important}
/* Navigation: desktop capsule, its tray and "More" sheet, phone top and bottom bars, side drawer. */
${H}{--gdc-nav:linear-gradient(180deg,rgba(var(--gdc-rgb),.22),rgba(var(--gdc-rgb-b),.12) 55%,rgba(var(--gdc-rgb-b),.22)),rgba(var(--gdc-surface),var(--gdc-navfill))}
${H} #gdlNav#gdlNav :is(#gdlGlass,#gdlTray),${H} #gdlSheet#gdlSheet,
${H}.gdl-on #desktopNav#desktopNav .desktop-nav-brand,
${H}:not(.gdl-on) #desktopNav#desktopNav,
${H} :is(.mobile-topbar,.tab-bar),
${H} #appShell#appShell>.sidebar,
${H} .plan-badge,${H} .plan-badge-mobile{background:var(--gdc-nav)!important;border-color:rgba(var(--gdc-rgb),.34)!important;-webkit-backdrop-filter:blur(var(--gdc-blur))!important;backdrop-filter:blur(var(--gdc-blur))!important}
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
#gdcPanel .gdc-h{margin:16px 0 8px}
#gdcPanel .gdc-bgs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#gdcPanel .gdc-bg{cursor:pointer;aspect-ratio:3/4;padding:0;border-radius:11px;border:2px solid rgba(255,255,255,.12);background:#000 center/cover no-repeat;display:flex;align-items:flex-end;overflow:hidden;color:#fff;font:10px system-ui,sans-serif}
#gdcPanel .gdc-bg span{width:100%;padding:4px 2px;background:rgba(0,0,0,.65)}
#gdcPanel .gdc-bg[aria-pressed=true]{border-color:#fff}
#gdcPanel .gdc-note{margin:12px 0 0;font-size:11.5px;color:rgba(242,244,243,.7)}
#gdcPanel [hidden]{display:none}
#gdcPanel input[type=file]{display:block;width:100%;margin-top:6px;font-size:11px}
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
    '<label>Glass transparency<input type="range" data-k="clear" min="0" max="100" step="5"></label>' +
    '<h3 class="gdc-h">Background</h3><div class="gdc-bgs">' +
    BGS.map(b => `<button type="button" class="gdc-bg" data-pick="${b.id}" style="background-image:url(bg-${b.id}.webp?v=2)"><span>${b.name}</span></button>`).join('') +
    '</div><label data-own>Your own background<input type="file" accept="image/*" data-bg></label>' +
    '<p class="gdc-note" data-upsell>Uploading your own background is part of Elite and above.</p>' +
    '<button type="button" class="gdc-reset" data-reset>Reset colours</button>';

  function sync() {
    panel.querySelectorAll('.gdc-pack').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.pack === S.pack)));
    panel.querySelector('[data-k=hue]').value = S.hue;
    panel.querySelector('[data-k=clear]').value = S.clear;
    syncBg();
  }
  function syncBg() {
    panel.querySelectorAll('.gdc-bg').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.pick === current())));
    panel.querySelector('[data-own]').hidden = !isElite();
    panel.querySelector('[data-upsell]').hidden = isElite();
  }
  const update = () => { save(); apply(); sync(); dispatchEvent(new Event('gd:glass')); };
  window.GDGlass = { get: () => S.clear, set: v => { S.clear = Number(v); update(); } };
  const open = show => { if (show) syncBg(); panel.hidden = !show; btn.setAttribute('aria-expanded', String(show)); };
  btn.addEventListener('click', () => open(panel.hidden));
  panel.addEventListener('click', e => {
    const pick = e.target.closest('.gdc-pack');
    if (pick) { S.pack = pick.dataset.pack; S.hue = 0; update(); }
    const bg = e.target.closest('.gdc-bg');
    if (bg) {
      try { localStorage.setItem('gd_bg_choice', bg.dataset.pick); } catch (x) {}
      S.pack = BGS.find(b => b.id === bg.dataset.pick).pack; S.hue = 0;
      dispatchEvent(new Event('gd:bg')); update();
    }
    if (e.target.closest('[data-reset]')) { S = Object.assign({}, DEFAULTS); update(); }
  });
  panel.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    S[k] = Number(e.target.value); update();
  });
  // Own picture: shrunk and kept on this device, under the same key the Elite Portal uses.
  panel.addEventListener('change', e => {
    const file = e.target.matches('[data-bg]') && e.target.files[0]; if (!file || !isElite()) return;
    const say = m => { if (typeof showToast === 'function') showToast(m); };
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); say('That file could not be read as an image.'); };
    img.onload = () => {
      const k = Math.min(1, 1920 / Math.max(img.width, img.height)), c = d.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      try { localStorage.setItem('gd_bg_image', c.toDataURL('image/jpeg', .8)); localStorage.setItem('gd_bg_choice', 'own'); dispatchEvent(new Event('gd:bg')); say('Background updated.'); }
      catch (x) { say('Not enough browser storage. Try a smaller image.'); }
    };
    img.src = url; e.target.value = '';
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  d.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn) open(false); });

  d.body.append(btn, panel);
  // The picture or the plan changed: retint and refresh the picker.
  addEventListener('gd:bg', () => { apply(); syncBg(); });
  apply(); sync();
  // Theme switches and Portal Studio write the same variables; put the chosen package back.
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-theme', 'style'] });
})();
