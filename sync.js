// Shares one save between devices. Uses $, S, KEY, VIEWS, and view from app.js, and petRules and planBonus from pet.js if they are there.
// Each device keeps the last shared copy (the base). To sync, it works out what has changed here since then, adds that to the
// shared copy, and writes it back only if nobody else has written meanwhile. Practice on both devices is kept, whatever the order.
// The private code never leaves the device: it makes the document's address and the key that encrypts the save.
const { syncSoon, showSync, paintShared } = (() => {
// The Firebase web config. These values are public; firestore.rules is what protects the data. null turns sharing off.
const CLOUD = { projectId: 'earworm-259fc', apiKey: 'AIzaSyDc8cb_Hu_nOeBoBWbXtSXxJj3JS7jTbP8' };
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', SIZE = 20;   // no 0, 1, I, L or O, which are easily mixed up. 20 characters is about 99 bits
const rules = () => typeof petRules === 'object' ? petRules : { WELCOME: 0, PLAN_BONUS: 5, costOf: () => 0 };
const clone = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const text = x => JSON.stringify(x, (k, v) => isObj(v) ? Object.fromEntries(Object.keys(v).sort().map(n => [n, v[n]])) : v);
const same = (a, b) => text(a) === text(b);

// ---- merging ----
// Totals that grow on both devices, so changes are added up. Everything else that differs goes to the side named in prefer.
const ADDED = [/^days\/[^/]+\/[^/]+$/, /^pet\/(stars|spot)$/];
const WHOLE = /^prog\/[^/]+$/;   // taken from one side complete, because its parts belong together
function mix(b, l, r, prefer, path) {
  const nums = [b, l, r].every(x => x === undefined || typeof x === 'number');
  if (nums && ADDED.some(p => p.test(path))) return l === undefined && r === undefined ? undefined : Math.max(0, (r || 0) + (l || 0) - (b || 0));
  if (path === 'pet/bonusDay' && l && r) return l > r ? l : r;
  if (same(l, b)) return r;
  if (same(r, b)) return l;   // l and r may match and still each hold a new count, so look inside before treating them as equal
  if (Array.isArray(l) && Array.isArray(r)) {   // a set of entries: keep what either side added, drop what either side removed
    const had = new Set((Array.isArray(b) ? b : []).map(text)), mine = new Set(l.map(text)), theirs = new Set(r.map(text));
    const out = [...r.filter(x => mine.has(text(x)) || !had.has(text(x))), ...l.filter(x => !theirs.has(text(x)) && !had.has(text(x)))];
    return out.every(x => isObj(x) && x.t) ? out.sort((x, y) => x.t - y.t) : out;
  }
  // Where each activity has got to: the latest move up or down counts, so a device that hadn't heard of it can't undo it
  if (WHOLE.test(path) && isObj(l) && isObj(r)) {
    const [x, y] = (l.from || 0) > (r.from || 0) ? [l, r] : [r, l];
    return l.rung === r.rung ? { ...y, ...x, from: y.from || x.from, day: l.day > r.day ? l.day : r.day } : x;
  }
  if (isObj(l) && isObj(r) && !WHOLE.test(path)) {
    const out = {}, was = isObj(b) ? b : {};
    new Set([...Object.keys(r), ...Object.keys(l)]).forEach(k => { const v = mix(was[k], l[k], r[k], prefer, path ? path + '/' + k : k); if (v !== undefined) out[k] = v; });
    return out;
  }
  return l === undefined ? r : r === undefined ? l : prefer === 'l' ? l : r;
}
const practice = s => Object.values(s.days || {}).reduce((n, d) => n + Object.values(d).reduce((a, x) => a + (+x || 0), 0), 0);
// base is null the first time a device joins: then both saves are added together, and the one with more practice settles differences
// gen is the time of the last reset. Once devices are linked, a later reset replaces everything from before it.
function merge(base, l, r) {
  if (base && (l.gen || 0) !== (r.gen || 0)) return clone((l.gen || 0) > (r.gen || 0) ? l : r);
  const b = { ...base }; if (!b.pet) b.pet = { name: '', stars: l.pet && r.pet ? rules().WELCOME : 0, own: [], wear: [] };
  const prefer = base ? ((l.at || 0) > (r.at || 0) ? 'l' : 'r') : practice(l) > practice(r) ? 'l' : 'r';
  const out = clone(mix(b, l, r, prefer, '')), bp = b.pet || {}, lp = l.pet, rp = r.pet;
  out.at = Math.max(l.at || 0, r.at || 0);
  if (l.gen || r.gen) out.gen = Math.max(l.gen || 0, r.gen || 0);
  if (lp && rp && out.pet) {
    const raw = (rp.stars || 0) + (lp.stars || 0) - (bp.stars || 0), had = bp.own || [];
    let back = 0;   // something bought on both devices is paid for once, and the daily bonus is earned once
    (lp.own || []).forEach(id => { if ((rp.own || []).includes(id) && !had.includes(id)) back += rules().costOf(id); });
    if (lp.bonusDay && lp.bonusDay === rp.bonusDay && lp.bonusDay !== bp.bonusDay) back -= rules().PLAN_BONUS;
    out.pet.stars = Math.max(0, raw + back);
  }
  return out;
}

// ---- the save on this device ----
// S.sync holds the code, this device's id, the base, and any write whose answer hasn't arrived. It stays on the device.
// S.left is what a device that stopped sharing needs to rejoin the same copy without counting anything twice.
const state = () => { const { sync, left, ...rest } = S; return clone(rest); };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
function replace(next) { Object.keys(S).forEach(k => delete S[k]); Object.assign(S, next); }
// The shared copy is now `shared`, and already includes this device up to `upTo`. Keep anything done here since.
function adopt(upTo, shared) {
  if (!S.sync) return;   // another tab has just stopped sharing
  const before = state(), next = merge(upTo, before, shared), sync = { ...S.sync, base: shared, pend: [] };
  if (!same(before, next)) {
    replace({ ...next, sync });
    // This device may have settled today's steps before yesterday's practice elsewhere arrived. Look again, unless today's has begun.
    if (!same(before.log, next.log)) Object.keys(OPTOF).filter(k => S.prog && S.prog[k] && !logOf(k).some(e => dayOf(e.t) === dayKey())).forEach(k => { S.prog[k].day = ''; prog(k); });
    setPlan(); if (typeof planBonus === 'function') planBonus(); repaint(); }
  else S.sync = sync;
  store(); paintShared();
}
// An open exercise is left alone. It reads S afresh next time.
function repaint() {
  paintStars(); paintNav();
  if (['today', 'cage', 'progress'].includes(view) && !/INPUT|SELECT/.test(document.activeElement.tagName)) VIEWS[view][0]();
}

// ---- the shared copy ----
const bytes = n => crypto.getRandomValues(new Uint8Array(n));
const hex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');
const clean = c => c.toUpperCase().replace(/[^0-9A-Z]/g, '');
const pretty = c => c.match(/.{1,4}/g).join(' ');
function newCode() { let c = ''; while (c.length < SIZE) { const x = bytes(1)[0] & 31; if (x < ABC.length) c += ABC[x]; } return c; }
const keys = {};
const keysFor = code => keys[code] = keys[code] || (async () => {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('earworm'), iterations: 200000 }, raw, 512));
  return { id: hex(b.slice(0, 32)), key: await crypto.subtle.importKey('raw', b.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
})();
const through = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(key, x) {
  const iv = bytes(12), zip = await through(JSON.stringify(x), new CompressionStream('gzip'));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, zip));
  let s = ''; [iv, body].forEach(a => a.forEach(c => { s += String.fromCharCode(c); })); return btoa(s);
}
async function unpack(key, s) {
  const a = Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const zip = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, key, a.slice(12));
  return JSON.parse(new TextDecoder().decode(await through(zip, new DecompressionStream('gzip'))));
}
const place = () => `projects/${CLOUD.projectId}/databases/(default)/documents`;
const address = end => `https://firestore.googleapis.com/v1/${place()}${end}?key=${CLOUD.apiKey}`;
const fail = why => Object.assign(new Error(why), { why });
async function ask(url, init) {
  let r; try { r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000), ...init }); } catch (e) { throw fail('offline'); }
  if (r.status === 403 || r.status === 401) throw fail('locked');
  if (r.status === 429 || r.status >= 500) throw fail('offline');
  return r;
}
async function pull(code) {
  const { id, key } = await keysFor(code), r = await ask(address('/saves/' + id));
  if (r.status === 404) return null;
  if (!r.ok) throw fail('odd');
  const doc = await r.json(); return { ...await unpack(key, doc.fields.data.stringValue), version: doc.updateTime };
}
// Writes only if the shared copy is still the version we read. false means another device got there first.
async function push(code, x, version) {
  const { id, key } = await keysFor(code), data = await pack(key, x);
  const write = { update: { name: `${place()}/saves/${id}`, fields: { data: { stringValue: data } } }, currentDocument: version ? { updateTime: version } : { exists: false } };
  const r = await ask(address(':commit'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [write] }) });
  if (r.ok) return true;
  const why = ((await r.json().catch(() => ({}))).error || {}).status;
  if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED', 'NOT_FOUND'].includes(why)) return false;
  throw fail('odd');
}

// ---- syncing ----
let busy = false, again = false, timer = 0, status = '';
async function once() {
  for (let go = 0; go < 6; go++) {
    const { code, dev } = S.sync, got = await pull(code);
    if (got) {
      // A write can arrive even though its answer was lost. The shared copy says which of our writes it last took in.
      const landed = (S.sync.pend || []).find(p => p.id === got.last[dev]);
      if (landed) adopt(landed.from, landed.to);
    }
    const mine = state(), next = got ? merge(S.sync.base, mine, got.state) : mine, last = { ...(got ? got.last : {}) };
    if (got) S.sync.shared = Object.keys({ ...last, [dev]: 1 }).length > 1;
    if (got && last[dev] && same(next, got.state)) return adopt(mine, next);
    last[dev] = hex(bytes(8));
    S.sync.pend = [...(S.sync.pend || []), { id: last[dev], from: mine, to: next }]; store();
    if (await push(code, { state: next, last }, got && got.version)) return adopt(mine, next);
  }
  throw fail('offline');
}
async function sync() {
  if (!CLOUD || !S.sync) return;
  if (busy) { again = true; return; }
  busy = true; clearTimeout(timer); tell('Sharing…');
  try { await (navigator.locks ? navigator.locks.request('earworm-sync', once) : once()); tell('Up to date.'); }
  catch (e) { tell(SAY[e.why] || SAY.odd); timer = setTimeout(sync, 60000); }
  busy = false;
  if (again) { again = false; syncSoon(); }
}
// Called by save(), so it must be quick and must not save again
function syncSoon() { S.at = Date.now(); if (!CLOUD || !S.sync) return; if (busy) { again = true; return; } clearTimeout(timer); timer = setTimeout(sync, 3000); }

// ---- the page ----
const SAY = {
  offline: 'Can’t reach the shared copy just now. Everything is saved on this device and will be shared later.',
  locked: 'The online store is locked. Everything is still saved on this device.',
  odd: 'Sharing didn’t work this time. Everything is still saved on this device.'
};
// For the first page: whether the practice on this device has reached the shared copy
const waiting = () => { const now = state(), b = S.sync.base || {}; return ['days', 'log', 'pet', 'nopiano'].some(k => !same(now[k], b[k])); };
function paintShared() {
  const el = $('shared'); el.hidden = !S.sync; if (!S.sync) return;
  el.textContent = waiting() ? (navigator.onLine ? 'Sharing this with your other devices…' : 'Saved here, but not shared yet. Open Earworm on this device once it has a signal.')
    : 'Shared with your other devices. If practice from one of them is missing here, open Earworm there for a moment.';
}
const tell = t => { status = t; if (view === 'today') paintShared(); if ($('syOut')) $('syOut').textContent = t; };
const ENTER = (lead, main) => `<form id="syForm"><label for="syIn">${lead}</label><span><input id="syIn" autocomplete="off" autocapitalize="characters" spellcheck="false"><button${main ? ' class="big"' : ''}>Connect</button></span></form>`;
function showSync() {
  const on = S.sync;
  const stop = `<details class="syReset"><summary>Stop sharing on this device</summary><p>This device forgets the code but keeps its own copy of everything. New practice here won’t reach the other devices, and theirs won’t reach this one. Nothing changes for them. You need the code to connect again, so check you have a copy.</p><button id="syStop">Stop sharing</button></details>`;
  $('sync').innerHTML = `<h1>Share between devices</h1>` + (on
    ? `<p class="lead">On the other device, open this page and enter this code. You only do it once.</p><p class="card syCode" id="syCode"></p><p class="soft">Keep a copy of the code somewhere safe. It is private, and it can bring everything back if a device is lost.</p><div class="row"><button id="syNow">Share now</button></div>${on.shared ? '' : `<details><summary>The other device already has a code</summary>${ENTER('Enter that code here')}</details>`}`
    : `<p class="lead">Keep the same stars, cage and practice on two devices. Nobody needs an account.</p><div class="row"><button class="big" id="syMake">Make a code</button></div>${ENTER('Already have a code from the other device?')}`) + '<p id="syOut" role="status"></p>'
    + (on ? stop : '') + `<details class="syReset"><summary>Start again from nothing</summary><p>This clears every star, the cage, all practice and the settings, ${on ? 'on every device that shares this code' : 'on this device'}. It can’t be undone.${on ? ' To clear only this device, stop sharing first.' : ''}</p><form id="rsForm"><label for="rsIn">Type RESET to confirm</label><span><input id="rsIn" autocomplete="off" autocapitalize="characters" spellcheck="false"><button id="rsGo" disabled>Clear everything</button></span></form></details>`;
  if (on) $('syCode').textContent = pretty(on.code);
  $('syOut').textContent = on ? status : '';
}
// The link to other devices is kept, so they are cleared too when they next share
function reset() {
  const { sync } = S;
  replace({ opts: {}, days: {}, gen: Math.max(Date.now(), (S.gen || 0) + 1), at: Date.now(), ...(sync && { sync }) }); store();
  location.hash = ''; location.reload();
}
function stopSharing() {
  if (busy) { tell('Just finishing…'); setTimeout(stopSharing, 300); return; }
  if (!S.sync) return;
  clearTimeout(timer); again = false;
  const { code, ...rest } = S.sync; busy = true;
  keysFor(code).then(({ id }) => {
    S.left = { ...rest, id }; delete S.sync; busy = false; store(); status = '';
    if (view !== 'sync') return;
    showSync(); tell('This device has stopped sharing. It still has its own copy. To clear that, use “Start again from nothing” below.');
  }, () => { busy = false; tell(SAY.odd); });
}
async function start(code, joining) {
  if (busy) return;
  busy = true; tell(joining ? 'Connecting…' : 'Making a code…'); let bad = '';
  try {
    const got = joining && await pull(code), back = S.left && S.left.id === (await keysFor(code)).id;
    if (joining && !got) bad = 'No shared copy has that code. Check each letter and number.';
    else if (!joining) {   // the code is shown only once the copy is really there
      const dev = hex(bytes(8)), mine = state();
      if (!await push(code, { state: mine, last: { [dev]: 'start' } })) throw fail('odd');
      S.sync = { code, dev, base: mine, pend: [] };
    } else if (back) { const { id, ...rest } = S.left; S.sync = { ...rest, code }; }
    else {   // this device's own resets don't count against the copy it is joining
      S.sync = { code, dev: hex(bytes(8)), base: null, pend: [] };
      if (got.state.gen) S.gen = got.state.gen; else delete S.gen;
    }
    if (!bad) { delete S.left; store(); }
  } catch (e) { bad = e.why === 'offline' ? 'This needs the internet. Check the connection and try again.' : SAY[e.why] || SAY.odd; }
  busy = false; again = false;
  if (bad) return tell(bad);
  showSync(); await sync();
  if (view === 'sync') showSync();
}
if (!CLOUD || !window.isSecureContext) return { syncSoon, paintShared: () => {}, showSync: () => { $('sync').innerHTML = '<h1>Share between devices</h1><p class="lead">Sharing isn’t switched on.</p>'; } };
const here = id => document.getElementById(id);   // this runs before app.js has defined $
here('syncLink').hidden = false;
here('sync').addEventListener('click', e => { if (e.target.id === 'syMake') start(newCode()); if (e.target.id === 'syNow') sync(); if (e.target.id === 'syStop') stopSharing(); });
const sure = () => clean($('rsIn').value) === 'RESET';
here('sync').addEventListener('input', e => { if (e.target.id === 'rsIn') $('rsGo').disabled = !sure(); });
here('sync').addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'rsForm') { if (sure()) reset(); return; }
  const c = clean($('syIn').value);
  if (S.sync && c === S.sync.code) return tell('That is this device’s own code. Enter it on the other device.');
  if (c.length !== SIZE) return tell(`The code has ${SIZE} letters and numbers. This one has ${c.length}.`);
  start(c, true);
});
addEventListener('online', sync);
document.addEventListener('visibilitychange', sync);   // send when leaving, fetch when coming back
// Another tab on this device has saved: use its copy, so that an old tab can't undo it
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; try { replace(JSON.parse(e.newValue)); repaint(); } catch (x) {} });
addEventListener('load', sync);   // once app.js has run
return { syncSoon, showSync, paintShared };
})();
