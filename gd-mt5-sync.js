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
      <section class="card mt5-sync-card"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><h3>Connected accounts</h3><button class="btn btn-primary" id="mt5PortalBtn" onclick="syncMT5ToPortal()" ${mt5State.connections.length?'':'disabled'}>Sync to portal</button></div><p class="hint">Adds new closed trades to your journal and dashboard, under the account chosen for each terminal below.</p><p class="hint" id="mt5PortalMsg" aria-live="polite"></p>${connections}</section><section class="card mt5-sync-card"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><h3>Account history and funding ledger</h3><button class="btn btn-ghost btn-sm" onclick="renderMT5Sync()">Refresh</button></div><p class="hint">Deal profit, commission, swap, fees, balance changes and account snapshots are kept together. Deposit and withdrawal labels follow the deal type and broker comment supplied by MT5.</p>${renderLedger()}</section><div id="mt5SyncMessage" aria-live="polite"></div>`;
  }
  /* ---------- Sync to portal: closed MT5 positions become journal trades ---------- */
  let syncing=false;
  function closedPositions(deals){
    const groups=new Map();
    for(const d of deals){
      if(!['BUY','SELL'].includes(d.deal_type)||!Number(d.position_id))continue;
      const key=`mt5:${d.connection_id}:${d.position_id}`;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(d);
    }
    const out=[];let reversed=0;
    for(const [key,list] of groups){
      if(list.some(d=>d.deal_entry==='INOUT')){reversed++;continue;}
      const opens=list.filter(d=>d.deal_entry==='IN'),closes=list.filter(d=>['OUT','OUT_BY'].includes(d.deal_entry));
      const volume=a=>a.reduce((n,d)=>n+Number(d.volume||0),0);
      if(!opens.length||!closes.length||volume(closes)<volume(opens)-0.00001)continue;
      const avg=a=>+(a.reduce((n,d)=>n+Number(d.price||0)*Number(d.volume||0),0)/volume(a)).toFixed(5);
      const level=k=>Number([...opens,...closes].find(d=>Number(d[k])>0)?.[k])||null;
      out.push({sl:level('sl'),tp:level('tp'),key,connection_id:opens[0].connection_id,ticket:String(opens[0].position_id),
        symbol:String(opens[0].symbol||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12),
        direction:opens[0].deal_type==='BUY'?'buy':'sell',lot:+volume(opens).toFixed(2),entry:avg(opens),exit:avg(closes),
        closedAt:new Date(Math.max(...closes.map(d=>Date.parse(d.deal_time)))),
        net:+list.reduce((n,d)=>n+Number(d.profit||0)+Number(d.commission||0)+Number(d.swap||0)+Number(d.fee||0),0).toFixed(2)});
    }
    return {out,reversed};
  }
  async function allHistory(){
    const first=await invoke('list',{offset:0});
    let page=first;
    while(page.has_more){page=await invoke('list',{offset:page.next_offset});first.deals.push(...page.deals);}
    first.next_offset=page.next_offset;first.has_more=false;
    return first;
  }
  window.syncMT5ToPortal=async function(){
    if(syncing||!currentUser||!tierAtLeast('pro'))return;
    syncing=true;
    const button=document.getElementById('mt5PortalBtn');
    if(button){button.disabled=true;button.textContent='Syncing…';}
    let message='';
    try{
      mt5State=await allHistory();
      if(typeof ensureFxRatesLoaded==='function')await ensureFxRatesLoaded();
      rolloverDayIfNeeded();
      const {out,reversed}=closedPositions(mt5State.deals);
      const have=new Set(state.trades.map(t=>t.mt5Key).filter(Boolean));
      const personal=state.rules.currency||'USD';
      let noProfile=0,noRate=0;
      const ready=[];
      for(const p of out){
        const c=mt5State.connections.find(x=>x.id===p.connection_id);
        const scope=c?.account_scope||'personal';
        const account=scope.startsWith('prop:')?scope.slice(5):'personal';
        /* skip rows synced before, or already imported from a statement */
        if(have.has(p.key)||state.trades.some(t=>String(t.ticket)===p.ticket&&(t.account||'personal')===account))continue;
        const firm=account==='personal'?null:getPropFirm(account);
        if(account!=='personal'&&!firm){noProfile++;continue;}
        const currency=firm?(firm.currency||personal):personal;
        const rate=!c?.currency||c.currency===currency?1:getCachedFxRate(c.currency,currency);
        if(rate==null){noRate++;continue;}
        ready.push({...p,account,net:+(p.net*rate).toFixed(2),currency});
      }
      const skipped=(noProfile?` ${noProfile} skipped: Prop Firm profile not found.`:'')+(noRate?` ${noRate} skipped: no exchange rate for the account currency.`:'')+(reversed?` ${reversed} reversed positions skipped; log those by hand.`:'');
      const cash=[];let held=0;
      for(const d of mt5State.deals){
        if(d.deal_type!=='BALANCE'||!(Number(d.profit)<0))continue;
        const c=mt5State.connections.find(x=>x.id===d.connection_id),scope=c?.account_scope||'personal';
        const account=scope.startsWith('prop:')?scope.slice(5):'personal',firm=account==='personal'?null:getPropFirm(account);
        if(account!=='personal'&&firm?.phase!=='funded'){held++;continue;}
        const currency=firm?.currency||personal,rate=!c?.currency||c.currency===currency?1:getCachedFxRate(c.currency,currency);
        if(rate==null){held++;continue;}
        const key=`mt5:${d.connection_id}:w${d.deal_ticket}`,date=todayStr(new Date(d.deal_time)),amount=+(Math.abs(d.profit)*rate).toFixed(2);
        const list=(firm?firm.payouts:state.psychology.withdrawals)||[];
        if(list.some(x=>x.mt5Key===key||(!x.mt5Key&&x.date===date&&Math.abs(x.amount-amount)<0.01)))continue;
        cash.push({account,row:{id:'pay_'+key,date,amount,note:'Synced from MT5',mt5Key:key}});
      }
      const fills=out.map(p=>({p,t:state.trades.find(t=>t.mt5Key===p.key)})).filter(({p,t})=>t&&((!t.sl&&p.sl)||(!t.tp&&p.tp)));
      const note=skipped+(held?` ${held} withdrawals skipped: prop account not funded, or no exchange rate.`:'');
      if(!ready.length&&!cash.length&&!fills.length){message='Nothing new to sync.'+note;return;}
      const counts={};ready.forEach(p=>{const n=p.account==='personal'?'Personal':'Prop: '+(getPropFirm(p.account)?.firmName||'Unnamed');counts[n]=(counts[n]||0)+1;});
      const split=Object.entries(counts).map(([n,v])=>`${n}: ${v}`).join('\n');
      const bare=ready.filter(p=>!p.sl||!p.tp).length;
      if(!window.confirm(`Sync ${ready.length} trade(s), ${cash.length} withdrawal(s), and add missing SL/TP to ${fills.length} trade(s)?\n${split}\n\n${bare} new trade(s) have no SL or TP and will lower your discipline score.`)){message='Sync cancelled. Nothing was added.';return;}
      for(const {account,row} of cash){
        const owner=account==='personal'?state.psychology:getPropFirm(account),field=account==='personal'?'withdrawals':'payouts';
        (owner[field]=owner[field]||[]).push(row);
      }
      let refreshToday=false;
      for(const {p,t} of fills){
        for(const [k,code] of [['sl','noSL'],['tp','noTP']]){
          if(t[k]||!p[k])continue;
          t[k]=p[k];
          const i=(t.ruleViolations||[]).indexOf(code);
          if(i>=0){t.ruleViolations.splice(i,1);t.ruleViolationLabels?.splice(i,1);}
        }
        if(t.date===todayStr())refreshToday=true;
      }
      ready.sort((a,b)=>a.closedAt-b.closedAt);
      const dates=new Set();let today=false;
      ready.forEach((p,i)=>{
        const date=todayStr(p.closedAt),result=p.net<0?'loss':'win',amount=Math.abs(p.net),isToday=date===todayStr();
        const missing=gdMissingLevelViolations(p.sl,p.tp);
        const trade={id:Date.now()+i,date,time:p.closedAt.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),result,rr:p.sl&&p.tp&&p.entry!==p.sl?+(Math.abs(p.tp-p.entry)/Math.abs(p.entry-p.sl)).toFixed(2):null,notes:'Synced from MT5',
          lossAmount:result==='loss'?amount:0,winAmount:result==='win'?amount:0,trader:'me',strategy:null,strategyType:null,logics:[],mood:null,
          screenshotPath:null,screenshotUrl:null,tvLink:null,openChartOnCalendar:false,pair:p.symbol,direction:p.direction,entry:p.entry,exit:p.exit,
          sl:p.sl,tp:p.tp,lot:p.lot,ticket:p.ticket,style:null,account:p.account,imported:true,mt5Key:p.key};
        const codes=[...missing.codes],labels=[...missing.labels];
        const flag=(code,label)=>{codes.push(code);labels.push(label);};
        const rules=state.rules||{};
        if(result==='loss'&&rules.maxRiskPerTrade!=null&&amount>rules.maxRiskPerTrade)flag('maxRiskPerTrade','Risk exceeded max per trade');
        if(isToday){
          today=true;state.day.tradesCount+=1;
          if(result==='loss'){
            const gate=p.currency===personal?amount:amount*(getCachedFxRate(p.currency,personal)??1);
            state.day.lossUsed=+(state.day.lossUsed+gate).toFixed(2);state.consecutiveLosses+=1;state.psychology.lastLossAt=p.closedAt.getTime();
          }else state.consecutiveLosses=0;
          if(rules.maxTrades!=null&&state.day.tradesCount>rules.maxTrades)flag('maxTrades','Over daily trade limit');
          if(rules.maxDailyLoss!=null&&state.day.lossUsed>rules.maxDailyLoss)flag('maxDailyLoss','Over daily loss limit');
          if(rules.maxConsecLosses!=null&&state.consecutiveLosses>0&&state.consecutiveLosses>=rules.maxConsecLosses)flag('maxConsecLosses','Consecutive losses at limit');
          state.day.ruleBrokenToday=true;state.streak.count=0;
        }else dates.add(date);
        trade.ruleViolations=codes;trade.ruleViolationLabels=labels;
        state.trades.push(trade);
      });
      fills.forEach(({t})=>dates.add(t.date));
      if(today||refreshToday)archiveDisciplineDay(state.day.date,computeDisciplineScore());
      dates.forEach(date=>gdRescoreDate(date));
      await saveState();renderAll();
      message=`Added ${ready.length} trade(s) and ${cash.length} withdrawal(s); updated SL/TP on ${fills.length}.`+note;
      notify(message);
    }catch(error){message='Sync failed: '+error.message;}
    finally{
      syncing=false;render();
      const box=document.getElementById('mt5PortalMsg');if(box)box.textContent=message;
    }
  };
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
