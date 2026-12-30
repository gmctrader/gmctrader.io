(() => {
const view = document.getElementById('view-dashboard'); if (!view) return;
const el = document.createElement('div'); el.id = 'gdo';
el.innerHTML = `<header class="w card"><div><h3 data-k="hi">Overview</h3><p data-k="date"></p></div></header>
<section class="card tilt peak w"><svg class="ridge" viewBox="0 0 1000 90" preserveAspectRatio="none" role="img" aria-label="Skyline of your equity against its best high"><polygon fill="#8a5a49"/><polygon fill="#14202e"/></svg>
<div class="hb"><div><small>Net profit, all time</small><div class="net" data-k="net"></div><small data-k="per"></small></div>
<div><h3 data-k="edge"></h3><p data-k="need"></p><div class="bar"><i></i><b></b></div><div class="row"><small>0%</small><small data-k="be"></small><small>100%</small></div></div></div></section>
<section class="card tilt"><div class="row"><h3>Equity curve</h3><div>${['30','90','All'].map(r=>`<button class="g" data-r="${r}" aria-pressed="${r==='All'}">${r==='All'?r:r+'D'}</button>`).join(' ')}</div></div>
<svg class="eq" viewBox="0 0 1000 200" preserveAspectRatio="none"><path fill="none" stroke="#7fe3c0" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><small data-k="tip"></small>
<div class="row st">${[['pf','Profit factor'],['aw','Average win'],['al','Average loss'],['wl','Wins and losses']].map(a=>`<div><small>${a[1]}</small><strong data-k="${a[0]}"></strong></div>`).join('')}</div></section>
<div class="side"><section class="card tilt coach"><h3>SciFe coach</h3><p data-k="coach" aria-live="polite"></p><button class="g" data-q="setup">Which setup earns the most?</button><button class="g" data-q="lose">When do I lose the most?</button><button class="g" data-q="chat">Open SciFe</button></section>
<section class="card tilt"><h3>Before your next trade</h3><p data-k="disc"></p><label><input type="checkbox">Risk per trade is set</label><label><input type="checkbox">Setup is in my playbook</label><label><input type="checkbox" disabled data-k="lim">Daily loss limit not reached</label><p data-k="go" aria-live="polite"></p></section></div>`;
view.prepend(el);
const actions = view.querySelector('.overview-topbar-actions'); if (actions) el.querySelector('header').append(actions);
const $ = k => el.querySelector(`[data-k="${k}"]`), set = (k,v) => $(k).textContent = v;
const money = n => (n<0?'-':'+') + curSym() + Math.round(Math.abs(n)).toLocaleString('en-US');
let range = 'All', list = [], curve = [];
const sorted = () => [...filteredTrades()].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
const run = a => a.reduce((o,t)=>(o.push(o[o.length-1]+pnlOf(t)),o),[0]);
const xy = (a,h,pad) => { const lo=Math.min(...a), span=(Math.max(...a)-lo)||1; return v=>h-pad-(v-lo)/span*(h-2*pad); };
function checks(){
  const max = state.rules.maxDailyLoss, ok = !(max && state.day.lossUsed >= max), box = [...el.querySelectorAll('input')];
  $('lim').checked = ok;
  set('go', box.every(b=>b.checked) ? 'Clear to trade.' : ok ? 'Tick each item before you enter.' : 'Daily limit reached. Stop for today.');
}
function draw(){
  list = sorted();
  const p = list.map(pnlOf), w = p.filter(v=>v>0), l = p.filter(v=>v<0), sum = a=>a.reduce((s,v)=>s+v,0);
  const n = p.length, net = sum(p), aw = w.length?sum(w)/w.length:0, al = l.length?-sum(l)/l.length:0;
  const win = n?Math.round(w.length/n*100):0, be = aw+al?Math.round(al/(aw+al)*100):0, d = win-be;
  const hi = document.getElementById('momentumBanner')?.textContent.match(/(Good \w+|Still at it)(, [^.]+)?/);
  set('hi', hi?hi[0]:'Overview');
  set('date', new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+'. Trade the plan, not the moment.');
  set('net', money(net)); $('net').classList.toggle('neg', net<0);
  set('per', n ? `${n} trades, about ${money(net/n).slice(1)} ${net<0?'lost':'earned'} per trade` : 'No trades yet');
  set('edge', !n ? 'Log a trade to see your edge' : d ? `Your edge: ${Math.abs(d)} points ${d>0?'above':'below'} break-even` : 'You are at break-even');
  set('need', n ? `At your win size, you need to win ${be}% of trades. You win ${win}%.` : '');
  el.querySelector('.bar i').style.width = win+'%'; el.querySelector('.bar b').style.left = be+'%';
  set('be', `Orange line: break-even ${be}%`);
  set('pf', l.length ? (sum(w)/-sum(l)).toFixed(2) : '—'); set('aw', money(aw).slice(1)); set('al', money(al).slice(1)); set('wl', `${w.length} / ${l.length}`);
  set('coach', !aw||!al ? 'Log a few wins and losses and I will compare their size.' : aw>=al ? `Your winners are ${(aw/al).toFixed(2)} times your losers. Protect that: set each stop and target before you enter.` : 'Your losers are bigger than your winners. Exit at your planned stop.');
  set('disc', `Discipline score ${document.getElementById('scoreNum')?.textContent||'—'}. Streak: ${state.streak.count} days.`);
  const eq = run(list), peak = eq.map((_,i)=>Math.max(...eq.slice(0,i+1)));
  const y = xy([...eq, ...peak],90,12);
  el.querySelectorAll('.ridge polygon').forEach((g,i)=>g.setAttribute('points','0,90 '+(i?eq:peak).map((v,j)=>`${j/(eq.length-1||1)*1000},${y(v)+i*8}`).join(' ')+' 1000,90'));
  chart(); checks();
}
function chart(){
  const from = new Date(); from.setDate(from.getDate()-range);
  curve = run(range==='All' ? list : list.filter(t=>t.date>=localIso(from)));
  const y = xy(curve,200,10);
  el.querySelector('.eq path').setAttribute('d', curve.map((v,i)=>`${i?'L':'M'}${i/(curve.length-1||1)*1000} ${y(v)}`).join(''));
  set('tip', curve.length>1 ? 'Point at the curve to read any trade.' : 'No trades in this period.');
}
el.querySelector('.eq').addEventListener('pointermove', e => {
  if (curve.length<2) return; const r = e.currentTarget.getBoundingClientRect();
  const i = Math.max(1, Math.round((e.clientX-r.left)/r.width*(curve.length-1)));
  set('tip', `Trade ${i}: ${money(curve[i]-curve[i-1])}, running total ${money(curve[i])}`);
});
const best = (key, a) => { const m = {}; a.forEach(t=>m[key(t)]=(m[key(t)]||0)+pnlOf(t)); return Object.entries(m).sort((x,z)=>z[1]-x[1]); };
el.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.r) { range=b.dataset.r; el.querySelectorAll('[data-r]').forEach(x=>x.setAttribute('aria-pressed',x===b)); chart(); }
  if (b.dataset.q==='setup') { const top = best(t=>t.strategyName||t.strategyType||'Untagged', list)[0]; set('coach', top ? `${top[0]} has your best total: ${money(top[1])}.` : 'No trades yet.'); }
  if (b.dataset.q==='lose') { const low = best(t=>new Date(t.date+'T12:00').toLocaleDateString('en-GB',{weekday:'long'}), list.filter(t=>pnlOf(t)<0)).pop(); set('coach', low ? `${low[0]} costs you the most: ${money(low[1])} in losing trades.` : 'No losing trades yet.'); }
  if (b.dataset.q==='chat') { const nav = document.querySelector('.side-navbtn[data-view="scife"]'); nav ? nav.click() : window.openSciFeWorkspace?.(); }
});
el.addEventListener('change', checks);
const safe = () => { try { draw(); } catch (e) { console.warn('Overview', e); } };
['renderHeroStats','renderMomentumBanner','renderDisciplineScore'].forEach(f => { const o = window[f]; if (o) window[f] = function(){ const r = o.apply(this,arguments); safe(); return r; }; });
safe();
})();
