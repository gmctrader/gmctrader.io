/* Ghost Discipline — Portal Studio (Elite & Premium). Restyles the portal: glass, font, cards, radius, density.
   Saved per device; applied only while the account is Elite or higher. Client-side convenience, not a security boundary. */
(() => {
  const d = document, root = d.documentElement, $ = id => d.getElementById(id), KEY = 'gd_portal_look';
  const DEF = { font: 'default', card: 'glass', radius: 'soft', density: 'comfortable' };
  const FONTS = { default: ['Default', ''], inter: ['Inter', 'Inter'], sora: ['Sora', 'Sora'], grotesk: ['Space Grotesk', 'Space Grotesk'], manrope: ['Manrope', 'Manrope'], plex: ['Plex Mono', 'IBM Plex Mono'] };
  const RAD = { sharp: '4px', soft: '14px', round: '26px' };
  const eliteNow = () => { try { if (typeof tierAtLeast === 'function') return tierAtLeast('elite'); return localStorage.getItem('gd_elite_ok') === '1'; } catch (e) { return false; } };
  const read = () => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { ...DEF }; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const css = d.createElement('style');
  css.textContent = `html:root[data-gdl-card=solid]:not(#_a):not(#_b):not(#_c):not(#_d) :is(.card,.auth-card,.package-card,.ep-card){background:#0b1210!important;background-image:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html:root[data-gdl-card=outline]:not(#_a):not(#_b):not(#_c):not(#_d) :is(.card,.auth-card,.package-card,.ep-card){background:transparent!important;background-image:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;border:1px solid var(--bronze)!important}
html:root[data-gdl-r]:not(#_a):not(#_b):not(#_c):not(#_d) :is(.card,.btn,.auth-card,.package-card,.ep-card){border-radius:var(--gdl-r)!important}
html:root[data-gdl-density=compact]:not(#_a) :is(.card,.auth-card,.package-card,.ep-card){padding:14px 16px!important}html:root[data-gdl-density=spacious]:not(#_a) :is(.card,.auth-card,.package-card,.ep-card){padding:30px 34px!important}
html[data-gdl-glow] #gdxBg::after{content:'';position:absolute;inset:0;background:radial-gradient(900px 520px at 12% -8%,rgba(var(--gdl-rgb),var(--gdl-glow)),transparent 62%),radial-gradient(700px 480px at 100% 100%,rgba(var(--gdl-rgb),calc(var(--gdl-glow)*.7)),transparent 62%)}
html[data-gdl-font] body,html[data-gdl-font] button,html[data-gdl-font] input,html[data-gdl-font] select,html[data-gdl-font] textarea{font-family:var(--gdl-font),sans-serif!important}
.gs{margin-bottom:var(--gs-gap,18px)}.gs-hero p{max-width:720px;color:var(--slate,#9fb0a8);line-height:1.7}.gs-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.gs-chips span{padding:6px 12px;border:1px solid var(--bronze-dim,#063b2c);border-radius:99px;font-size:12px;color:var(--bronze-bright)}
.gs-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px;margin:12px 0}.gs-sw button{display:flex;align-items:center;gap:9px;padding:10px 12px;border:1px solid rgba(255,255,255,.1);border-radius:12px;background:rgba(255,255,255,.03);font-size:12.5px;font-weight:600;color:inherit;cursor:pointer;transition:.2s}
.gs-sw button i{width:18px;height:18px;border-radius:50%;flex:none}.gs-sw button:hover{transform:translateY(-2px);border-color:var(--bronze)}.gs-sw button.on{border-color:var(--bronze-bright);box-shadow:0 0 0 1px var(--bronze-bright),0 0 22px -6px var(--bronze)}
.gs-row{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 0;border-top:1px solid rgba(255,255,255,.06)}.gs-row small{display:block;color:var(--slate,#8b9c95);font-size:11.5px}
.gs-seg{display:inline-flex;flex-wrap:wrap;gap:4px;padding:4px;border:1px solid rgba(255,255,255,.1);border-radius:12px}.gs-seg button{padding:7px 13px;border:0;border-radius:9px;background:none;color:inherit;font-size:12.5px;font-weight:600;cursor:pointer}.gs-seg button.on{background:rgba(255,255,255,.2);color:#fff;box-shadow:inset 0 0 0 1px var(--bronze-bright)}
.gs-prev{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px;padding:14px;border:1px dashed var(--bronze-dim);border-radius:14px}.gs-prev b{color:var(--bronze-bright)}`;
  d.head.appendChild(css);

  function apply() {
    const s = read(), on = eliteNow(), a = ['gdl-card', 'gdl-r', 'gdl-density', 'gdl-font'].map(x => 'data-' + x);
    ['--gdl-r', '--gdl-font'].forEach(p => root.style.removeProperty(p));
    a.forEach(x => root.removeAttribute(x));
    if (!on) return;
    if (s.card !== 'glass') root.setAttribute('data-gdl-card', s.card);
    if (s.radius !== 'soft') { root.setAttribute('data-gdl-r', ''); root.style.setProperty('--gdl-r', RAD[s.radius]); }
    if (s.density !== 'comfortable') root.setAttribute('data-gdl-density', s.density);
    if (s.font !== 'default') {
      const f = FONTS[s.font][1];
      if (!$('gdlFont-' + s.font)) { const l = d.createElement('link'); l.id = 'gdlFont-' + s.font; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f.replace(/ /g, '+') + ':wght@400;500;600;700&display=swap'; d.head.appendChild(l); }
      root.setAttribute('data-gdl-font', ''); root.style.setProperty('--gdl-font', `'${f}'`, 'important');
    }
  }
  const seg = (k, opts, cur) => `<div class="gs-seg" role="group">${Object.entries(opts).map(([v, t]) => `<button type="button" data-sk="${k}" data-sv="${v}" class="${cur === v ? 'on' : ''}">${Array.isArray(t) ? t[0] : t}</button>`).join('')}</div>`;
  const glass = () => window.GDGlass ? GDGlass.get() : 45;
  const row = (title, note, control) => `<div class="gs-row"><div><b>${title}</b><small>${note}</small></div>${control}</div>`;
  function html() {
    const s = read();
    return `<div id="gdStudio"><div class="card gs"><h3>Desk appearance</h3>
${row('Glass transparency', '<span id="gsGlassVal">' + glass() + '%</span>. At 100% the glass is completely clear.', `<input type="range" id="gsGlass" min="0" max="100" step="5" value="${glass()}" aria-label="Glass transparency" style="width:min(320px,100%)">`)}
${row('Card style', 'Glass, solid fill or outline. Transparency applies to Glass.', seg('card', { glass: 'Glass', solid: 'Solid', outline: 'Outline' }, s.card))}
${row('Typeface', 'Body text, buttons and inputs', seg('font', FONTS, s.font))}
${row('Corners', 'Cards and buttons', seg('radius', { sharp: 'Sharp', soft: 'Soft', round: 'Round' }, s.radius))}
${row('Density', 'Space inside cards', seg('density', { compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious' }, s.density))}
<div class="gs-row"><small>Colours and backgrounds are on the round colour button.</small><button class="btn btn-ghost" type="button" id="gsReset">Reset to default</button></div></div></div>`;
  }
  const ensure = () => { const h = $('elitePortalRoot'); if (h && eliteNow() && h.firstChild && !$('gdStudio')) h.insertAdjacentHTML('afterbegin', html()); };
  const redraw = () => { const e = $('gdStudio'); if (e) e.outerHTML = html(); };
  const set = (k, v) => { const s = read(); s[k] = v; save(s); apply(); redraw(); };
  d.addEventListener('click', e => {
    const h = $('gdStudio'); if (!h || !h.contains(e.target)) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'gsReset') { save({ ...DEF }); apply(); if (window.GDGlass) GDGlass.set(45); redraw(); return; }
    if (b.dataset.sk) set(b.dataset.sk, b.dataset.sv);
  });
  d.addEventListener('input', e => { if (e.target.id === 'gsGlass' && window.GDGlass) GDGlass.set(e.target.value); });
  addEventListener('gd:glass', () => { const i = $('gsGlass'); if (i) { i.value = glass(); $('gsGlassVal').textContent = glass() + '%'; } });
  const wrap = () => { if (typeof window.applyTierLocks !== 'function' || window.applyTierLocks.__gs) return; const o = window.applyTierLocks; window.applyTierLocks = function () { const r = o.apply(this, arguments); try { apply(); ensure(); } catch (e) {} return r; }; window.applyTierLocks.__gs = true; };
  const boot = () => { apply(); wrap(); const h = $('elitePortalRoot'); if (h) { new MutationObserver(ensure).observe(h, { childList: true }); ensure(); } };
  d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', boot) : boot();
  addEventListener('load', () => { wrap(); apply(); setTimeout(apply, 2500); });
})();
