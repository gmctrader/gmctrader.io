import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const url = Deno.env.get('SUPABASE_URL')!;
const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const sha = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))).map(x => x.toString(16).padStart(2, '0')).join('');
const random = (n: number) => { const b = crypto.getRandomValues(new Uint8Array(n)); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); };
const safeText = (v: unknown, max = 120) => String(v ?? '').slice(0, max);
const numeric = (v: unknown) => Number.isFinite(Number(v)) ? Number(v) : 0;

async function signedUser(req: Request) {
  const header = req.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const client = createClient(url, anon, { global: { headers: { Authorization: header } }, auth: { persistSession: false } });
  const { data } = await client.auth.getUser();
  return data.user || null;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Use POST.' }, 405);
  try {
    const body = await req.json();
    const action = safeText(body.action, 30);

    if (action === 'pair') {
      const code = safeText(body.code, 40).toUpperCase();
      const login = safeText(body.login, 32), server = safeText(body.server, 120);
      if (!/^[A-F0-9]{12}$/.test(code) || !login || !server) return reply({ error: 'Pairing code or account details are invalid.' }, 400);
      const { data: owner, error: redeemErr } = await admin.rpc('redeem_mt5_pairing_code', { p_code_hash: await sha(code) });
      if (redeemErr || !owner) return reply({ error: 'That pairing code is expired or already used. Generate a new code in Ghost Discipline.' }, 410);
      const token = random(32);
      const { data: connection, error } = await admin.from('mt5_connections').upsert({ user_id: owner, account_login: login, server, currency: safeText(body.currency, 12), account_mode: safeText(body.mode, 20), account_label: safeText(body.label, 80), token_hash: await sha(token), active: true, last_sync_at: null }, { onConflict: 'user_id,account_login,server' }).select('id').single();
      if (error) return reply({ error: 'Could not register this account.' }, 500);
      return reply({ token, connection_id: connection.id });
    }

    if (action === 'sync') {
      const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (token.length < 32) return reply({ error: 'Device token is missing.' }, 401);
      const { data: connection } = await admin.from('mt5_connections').select('id,user_id,account_login,server,active').eq('token_hash', await sha(token)).maybeSingle();
      if (!connection?.active) return reply({ error: 'This connection was revoked. Pair it again from Ghost Discipline.' }, 401);
      const { data: account } = await admin.from('trader_data').select('tier,paid_until').eq('user_id', connection.user_id).maybeSingle();
      if (!account || !['pro', 'elite', 'premium'].includes(String(account.tier).toLowerCase()) || (account.paid_until && new Date(account.paid_until).getTime() < Date.now())) return reply({ error: 'MT5 Auto Sync requires active Pro, Elite or Premium access.' }, 403);
      if (safeText(body.login, 32) !== connection.account_login || safeText(body.server, 120) !== connection.server) return reply({ error: 'The terminal account does not match this connection.' }, 403);
      const deals = Array.isArray(body.deals) ? body.deals.slice(0, 250) : [];
      const rows = deals.map((d: Record<string, unknown>) => ({ connection_id: connection.id, deal_ticket: Math.trunc(numeric(d.ticket)), position_id: Math.trunc(numeric(d.position_id)), deal_time: new Date(numeric(d.time) * 1000).toISOString(), deal_type: safeText(d.type, 30), deal_entry: safeText(d.entry, 30), symbol: safeText(d.symbol, 40), volume: numeric(d.volume), price: numeric(d.price), sl: numeric(d.sl), tp: numeric(d.tp), profit: numeric(d.profit), commission: numeric(d.commission), swap: numeric(d.swap), fee: numeric(d.fee), balance_after: d.balance_after == null ? null : numeric(d.balance_after), comment: safeText(d.comment, 240), raw: d }));
      if (rows.some((r: { deal_ticket: number }) => !r.deal_ticket)) return reply({ error: 'A deal ticket is invalid.' }, 400);
      if (rows.length) {
        const { error } = await admin.from('mt5_deals').upsert(rows, { onConflict: 'connection_id,deal_ticket' });
        if (error) return reply({ error: 'History upload failed.' }, 500);
      }
      const snapshot = body.snapshot;
      if (snapshot && Number.isFinite(Number(snapshot.time))) await admin.from('mt5_account_snapshots').upsert({ connection_id: connection.id, sampled_at: new Date(numeric(snapshot.time) * 1000).toISOString(), balance: numeric(snapshot.balance), equity: numeric(snapshot.equity), margin: numeric(snapshot.margin), free_margin: numeric(snapshot.free_margin) }, { onConflict: 'connection_id,sampled_at', ignoreDuplicates: true });
      await admin.from('mt5_connections').update({ last_sync_at: new Date().toISOString() }).eq('id', connection.id);
      return reply({ accepted: rows.length });
    }

    const user = await signedUser(req);
    if (!user) return reply({ error: 'Sign in to manage MT5 sync.' }, 401);
    if (action === 'create_code') {
      const { data: account } = await admin.from('trader_data').select('tier,paid_until').eq('user_id', user.id).maybeSingle();
      if (!account || !['pro', 'elite', 'premium'].includes(String(account.tier).toLowerCase()) || (account.paid_until && new Date(account.paid_until).getTime() < Date.now())) return reply({ error: 'MT5 Auto Sync is included with active Pro, Elite and Premium plans.' }, 403);
      const code = random(6).toUpperCase();
      const { error } = await admin.from('mt5_pairing_codes').insert({ user_id: user.id, code_hash: await sha(code), expires_at: new Date(Date.now() + 10 * 60_000).toISOString() });
      if (error) return reply({ error: 'Could not create a pairing code.' }, 500);
      return reply({ code, expires_in: 600 });
    }
    if (action === 'list') {
      const { data: connections, error } = await admin.from('mt5_connections').select('id,account_login,server,currency,account_mode,account_label,account_scope,active,last_sync_at,created_at').eq('user_id', user.id).order('created_at', { ascending: false });
      if (error) return reply({ error: 'Could not load MT5 connections.' }, 500);
      const ids = (connections || []).map(c => c.id);
      const offset = Math.max(0, Math.min(10000000, Math.trunc(numeric(body.offset))));
      const [dealResult, snapResult] = ids.length ? await Promise.all([
        admin.from('mt5_deals').select('connection_id,deal_ticket,position_id,deal_time,deal_type,deal_entry,symbol,volume,price,sl,tp,profit,commission,swap,fee,balance_after,comment').in('connection_id', ids).order('deal_time', { ascending: false }).range(offset, offset + 499),
        admin.from('mt5_account_snapshots').select('connection_id,sampled_at,balance,equity,margin,free_margin').in('connection_id', ids).order('sampled_at', { ascending: false }).limit(100)
      ]) : [{ data: [] }, { data: [] }];
      const deals = dealResult.data || [];
      return reply({ connections: connections || [], deals, snapshots: snapResult.data || [], next_offset: offset + deals.length, has_more: deals.length === 500 });
    }
    if (action === 'map') {
      const scope = safeText(body.scope, 80);
      if (scope !== 'personal' && !scope.startsWith('prop:')) return reply({ error: 'Choose Personal or a Prop Firm profile.' }, 400);
      if (scope.startsWith('prop:')) {
        const { data: row } = await admin.from('trader_data').select('prop_firm').eq('user_id', user.id).maybeSingle();
        const profiles = Array.isArray(row?.prop_firm) ? row.prop_firm : [];
        if (!profiles.some((p: { id?: string }) => p.id === scope.slice(5))) return reply({ error: 'That Prop Firm profile was not found.' }, 404);
      }
      const { error } = await admin.from('mt5_connections').update({ account_scope: scope, account_label: safeText(body.label, 80) }).eq('id', safeText(body.id, 50)).eq('user_id', user.id);
      return error ? reply({ error: 'Could not update account mapping.' }, 500) : reply({ ok: true });
    }
    if (action === 'revoke') {
      const { error } = await admin.from('mt5_connections').update({ active: false, token_hash: random(32) }).eq('id', safeText(body.id, 50)).eq('user_id', user.id);
      return error ? reply({ error: 'Could not revoke this connection.' }, 500) : reply({ ok: true });
    }
    return reply({ error: 'Unknown action.' }, 400);
  } catch (error) {
    console.error('mt5-sync:', error);
    return reply({ error: 'The MT5 sync request could not be completed.' }, 500);
  }
});
