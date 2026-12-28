(() => {
  'use strict';
  let mt5State = { connections: [], deals: [], snapshots: [], next_offset: 0, has_more: false };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = (value, currency='') => `${esc(currency)} ${Number(value||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`.trim();
  const time = value => { const d=new Date(value); return !value||Number.isNaN(d.getTime())?'—':d.toLocaleString(); };
  const dealLabel = deal => deal.deal_type==='BALANCE' ? (Number(deal.profit)>0?'DEPOSIT':Number(deal.profit)<0?'WITHDRAWAL':'BALANCE') : deal.deal_type;
  async function invoke(action, values={}) {
    const { data, error } = await sb.functions.invoke('mt5-sync', { body: { action, ...values } });
    if(error) throw new Error(data?.error || error.message || 'Request failed.');
    if(data?.error) throw new Error(data.error);
    return data;
  }
  function notify(message){ if(typeof showToast==='function') showToast(message); }
  function accountOptions(connection){
    const profiles=Array.isArray(state?.propFirms)?state.propFirms:[];
    return `<option value="personal" ${connection.account_scope==='personal'?'selected':''}>Personal account</option>`+profiles.map(p=>`<option value="prop:${esc(p.id)}" ${connection.account_scope==='prop:'+p.id?'selected':''}>Prop Firm · ${esc(p.firmName||'Unnamed account')}</option>`).join('');
  }
  function renderLedger(){
    const rows=mt5State.deals;
    const cashTypes=new Set(['BALANCE','CREDIT','CHARGE','CORRECTION','BONUS','COMMISSION','INTEREST','DIVIDEND','TAX']);
    const cash=mt5State.deals.filter(d=>cashTypes.has(d.deal_type)).length;
    const closed=mt5State.deals.filter(d=>['OUT','OUT_BY','INOUT'].includes(d.deal_entry)).length;
    const cur=mt5State.connections[0]?.currency||'';
    const netByCurrency=new Map();const funding=new Set(['BALANCE','CREDIT','BONUS','CORRECTION']);for(const d of mt5State.deals){if(funding.has(d.deal_type))continue;const code=mt5State.connections.find(c=>c.id===d.connection_id)?.currency||'';netByCurrency.set(code,(netByCurrency.get(code)||0)+Number(d.profit||0)+Number(d.commission||0)+Number(d.swap||0)+Number(d.fee||0));}
    const netSummary=Array.from(netByCurrency,([code,value])=>money(value,code)).join(' · ')||money(0,cur);
    return `<div class="mt5-sync-metrics"><div class="mt5-sync-metric"><b>${mt5State.connections.length}</b><span>Connected accounts</span></div><div class="mt5-sync-metric"><b>${mt5State.deals.length}</b><span>Recent history rows</span></div><div class="mt5-sync-metric"><b>${closed}</b><span>Closing deals</span></div><div class="mt5-sync-metric"><b>${cash}</b><span>Funding and adjustments</span></div><div class="mt5-sync-metric"><b>${netSummary}</b><span>Trading net (excl. deposits and withdrawals)</span></div><div class="mt5-sync-metric"><b>${time(mt5State.connections.reduce((latest,c)=>!latest||new Date(c.last_sync_at||0)>new Date(latest)?c.last_sync_at:latest,null))}</b><span>Latest sync</span></div></div>`+
      `<div class="mt5-sync-table-wrap"><table class="mt5-sync-table"><thead><tr><th>Time</th><th>Account / scope</th><th>Type</th><th>Symbol / note</th><th>Volume</th><th>Profit</th><th>Fees</th><th>Balance</th></tr></thead><tbody>${rows.map(d=>{const c=mt5State.connections.find(x=>x.id===d.connection_id);const currency=c?.currency||cur;return `<tr><td>${esc(time(d.deal_time))}</td><td>${esc(c?.account_label||c?.account_login||'MT5')}<div class="hint">${c?.account_scope?.startsWith('prop:')?'Prop Firm':'Personal'}</div></td><td>${esc(dealLabel(d))} · ${esc(d.deal_entry)}</td><td>${esc(d.symbol||d.comment||'Account movement')}</td><td>${Number(d.volume||0).toLocaleString()}</td><td class="${Number(d.profit)>=0?'mt5-sync-positive':'mt5-sync-negative'}">${money(d.profit,currency)}</td><td>${money(Number(d.commission||0)+Number(d.swap||0)+Number(d.fee||0),currency)}</td><td>${d.balance_after==null?'—':money(d.balance_after,currency)}</td></tr>`;}).join('')||'<tr><td colspan="8">History will appear after the EA completes its first sync.</td></tr>'}</tbody></table></div>${mt5State.has_more?'<button class="btn btn-ghost btn-sm" style="margin-top:12px" onclick="loadMoreMT5History()">Load older history</button>':''}`+
      `<h4 style="margin:22px 0 8px">Balance and equity snapshots</h4><div class="mt5-sync-table-wrap"><table class="mt5-sync-table"><thead><tr><th>Captured</th><th>Account / scope</th><th>Balance</th><th>Equity</th><th>Margin</th><th>Free margin</th></tr></thead><tbody>${mt5State.snapshots.map(s=>{const c=mt5State.connections.find(x=>x.id===s.connection_id);const currency=c?.currency||cur;return `<tr><td>${esc(time(s.sampled_at))}</td><td>${esc(c?.account_label||c?.account_login||'MT5')}<div class="hint">${c?.account_scope?.startsWith('prop:')?'Prop Firm':'Personal'}</div></td><td>${money(s.balance,currency)}</td><td>${money(s.equity,currency)}</td><td>${money(s.margin,currency)}</td><td>${money(s.free_margin,currency)}</td></tr>`;}).join('')||'<tr><td colspan="6">Snapshots appear after the EA connects.</td></tr>'}</tbody></table></div>`;
  }
  function render(){
    const root=document.getElementById('mt5SyncRoot'); if(!root)return;
    if(!currentUser){root.innerHTML='<div class="card"><p>Sign in to connect an MT5 account.</p></div>';return;}
    if(!tierAtLeast('pro')){root.innerHTML=`<div class="card"><h3>MT5 Auto Sync is part of Pro and above</h3><p>Upgrade to Pro to connect MT5, import complete account history and map each terminal to a Personal or Prop Firm profile.</p><button class="btn btn-primary" onclick="document.querySelector('.side-navbtn[data-view=packages]').click()">View packages</button></div>`;return;}
    const connections=mt5State.connections.map(c=>`<div class="mt5-sync-connection"><div><b>${esc(c.account_login)} · ${esc(c.server)}</b><div class="hint">${esc(c.currency)} · ${esc(c.account_mode)} · last sync ${esc(time(c.last_sync_at))}</div><div class="mt5-sync-status">${c.active?'Connected':'Revoked'}</div></div><select aria-label="Account profile" onchange="mapMT5Connection('${esc(c.id)}',this.value)">${accountOptions(c)}</select><button class="btn btn-ghost btn-sm" onclick="revokeMT5Connection('${esc(c.id)}')" ${c.active?'':'disabled'}>Revoke</button></div>`).join('')||'<p class="hint">No MT5 accounts connected yet.</p>';
    root.innerHTML=`<div class="mt5-sync-grid"><section class="card mt5-sync-card"><h3>Connect a MetaTrader 5 account</h3><p>Generate a one-use pairing code, add it to the EA input, and MT5 will send trade deals, account adjustments and balance snapshots to this private ledger.</p><button class="btn btn-primary" id="mt5GenerateBtn" onclick="generateMT5Code()">Generate pairing code</button><div id="mt5PairCode"></div><p class="hint">Codes expire after 10 minutes and can only pair once. You can revoke a connected terminal at any time.</p><a class="btn btn-primary" href="downloads/GhostDisciplineMT5Sync.ex5" download>Download compiled MT5 EA (.ex5)</a> <a class="btn btn-ghost" href="downloads/GhostDisciplineMT5Sync-Install.txt" download>Install guide</a></section>
      <section class="card mt5-sync-card"><h3>Install in MetaTrader 5</h3><ol class="mt5-sync-steps"><li>Download the compiled <b>.ex5</b> file. In MT5 choose <b>File → Open Data Folder</b>, open <b>MQL5 → Experts</b> and copy the file there.</li><li>In MT5, open <b>Tools → Options → Expert Advisors</b>. Enable <b>Allow WebRequest for listed URL</b>, then copy the sync address and paste it into the list.<br><button type="button" class="btn btn-ghost btn-sm" onclick="copyMT5Address()">Copy sync address</button></li><li>Return to MT5 and refresh Expert Advisors in Navigator. Drag <b>GhostDisciplineMT5Sync</b> onto one chart, allow Algo Trading, and paste your pairing code in the EA Inputs.</li><li>Back here, assign the account to Personal or a Prop Firm profile. The first historical import is sent in batches; ongoing syncs run about once a minute.</li></ol><p class="hint">The EA reads the broker’s MT5 history and never asks for or uploads your trading password.</p></section></div>
      <section class="card mt5-sync-card"><h3>Connected accounts</h3>${connections}</section><section class="card mt5-sync-card"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><h3>Account history and funding ledger</h3><button class="btn btn-ghost btn-sm" onclick="renderMT5Sync()">Refresh</button></div><p class="hint">Deal profit, commission, swap, fees, balance changes and account snapshots are kept together. Deposit and withdrawal labels follow the deal type and broker comment supplied by MT5.</p>${renderLedger()}</section><div id="mt5SyncMessage" aria-live="polite"></div>`;
  }
  window.renderMT5Sync=async function(){
    const root=document.getElementById('mt5SyncRoot'); if(!root)return;
    if(!currentUser||!tierAtLeast('pro')){render();return;}
    root.innerHTML='<div class="card"><div class="empty-state">Loading MT5 account records…</div></div>';
    try{mt5State=await invoke('list',{offset:0});render();}catch(error){root.innerHTML=`<div class="card"><h3>MT5 history could not load</h3><p class="mt5-sync-error">${esc(error.message)}</p><button class="btn btn-ghost" onclick="renderMT5Sync()">Try again</button></div>`;}
  };
  window.loadMoreMT5History=async function(){try{const page=await invoke('list',{offset:mt5State.next_offset});mt5State.deals.push(...page.deals);mt5State.next_offset=page.next_offset;mt5State.has_more=page.has_more;render();}catch(error){notify(error.message);}};
  window.copyMT5Address=function(){
    const address='https://euvfoyxntkqxoydgpqjq.supabase.co';
    const manual=()=>window.prompt('Copy this address:',address);
    if(!navigator.clipboard){manual();return;}
    navigator.clipboard.writeText(address).then(()=>notify('Sync address copied.')).catch(manual);
  };
  window.generateMT5Code=async function(){
    const button=document.getElementById('mt5GenerateBtn'), box=document.getElementById('mt5PairCode');if(button)button.disabled=true;
    try{const result=await invoke('create_code');if(box)box.innerHTML=`<div class="mt5-sync-code"><strong>${esc(result.code)}</strong><span class="hint">One use · expires in 10 minutes</span><button class="btn btn-ghost btn-sm" onclick="navigator.clipboard.writeText('${esc(result.code)}').then(()=>showToast('Pairing code copied'))">Copy code</button></div><p class="hint">Paste this into the EA’s <b>PairingCode</b> input during the first attach. After pairing, MT5 stores a device token locally.</p>`;}catch(error){if(box)box.innerHTML=`<p class="mt5-sync-error">${esc(error.message)}</p>`;}finally{if(button)button.disabled=false;}
  };
  window.mapMT5Connection=async function(id,scope){
    const connection=mt5State.connections.find(c=>c.id===id);const profile=(state?.propFirms||[]).find(p=>scope==='prop:'+p.id);
    try{await invoke('map',{id,scope,label:profile?.firmName||'Personal'});if(connection){connection.account_scope=scope;connection.account_label=profile?.firmName||'Personal';}notify('MT5 account profile updated.');}catch(error){notify(error.message);window.renderMT5Sync();}
  };
  window.revokeMT5Connection=async function(id){
    try{await invoke('revoke',{id});notify('MT5 connection revoked.');await window.renderMT5Sync();}catch(error){notify(error.message);}
  };
})();
