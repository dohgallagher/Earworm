// What comes next: the steps towards Grade 4, each day's mix, what to revisit, and the progress page.
// Uses $, S, save, dayKey, PLAN and go from app.js, and METRES, KEYS and pick from music.js.
// Steps follow ABRSM's 2027-28 piano sight-reading requirements. Each step adds one main thing. Within a step the
// help is taken away in stages, and it comes back when the next step starts, so only one thing gets harder at a time.
const SIMPLE = ['2/4', '3/4', '4/4'];
const G1KEYS = ['C', 'G', 'F'], G2KEYS = ['C', 'G', 'F', 'D', 'Am', 'Dm', 'Em', 'Gm'], G3KEYS = [...G2KEYS, 'A', 'Bb', 'Eb', 'Bm'];
// steps: [grade, what is new, settings]. An array in the settings means "choose one each time".
const STEPS = {
  tap: { stages: [{ pulse: 'all' }, { pulse: 'one' }, { pulse: 'fade' }], help: ['pulse on every beat', 'pulse on beat one', 'pulse goes silent halfway'], steps: [
    [1, 'Crotchets, quavers, minims', { level: '1', metre: SIMPLE }],
    [2, 'Dotted notes and rests', { level: '2', metre: SIMPLE }],
    [2, 'Tied notes', { level: '2', metre: SIMPLE, ties: true }],
    [3, 'Simple semiquavers and 3/8', { level: 's', metre: [...SIMPLE, '3/8'] }],
    [4, '6/8 joins in', { level: ['2', 's'], metre: ['6/8', '6/8', '3/8', '3/4', '4/4'] }],
    [4, 'Upbeats', { level: ['2', 's'], metre: [...SIMPLE, '6/8'], upbeat: true, ties: [true, false, false] }]] },
  hunt: { stages: [{}], help: [''], steps: [
    [1, 'Crotchets, quavers, minims', { level: '1', metre: SIMPLE }],
    [2, 'Dotted notes and rests', { level: '2', metre: SIMPLE }],
    [2, 'Tied notes', { level: '2', metre: SIMPLE, ties: true }],
    [3, 'Simple semiquavers and 3/8', { level: 's', metre: [...SIMPLE, '3/8'] }],
    [4, '6/8 joins in', { level: ['2', 's'], metre: ['6/8', '6/8', '3/8', '3/4', '4/4'] }],
    [4, 'Upbeats', { level: ['2', 's'], metre: [...SIMPLE, '6/8'], upbeat: true, ties: [true, false, false] }]] },
  shapes: { stages: [{ look: '0' }, { look: '3' }, { look: '1' }], help: ['look as long as you like', '3 seconds to look', '1 second to look'], steps: [
    [1, 'Steps and small jumps', { kind: 'int', sizes: [[2, 3, 4, 5]] }],
    [2, 'Every jump up to an octave', { kind: 'int', sizes: [[2, 3, 4, 5, 6, 7, 8]] }],
    [3, 'Scales, arpeggios, broken chords', { kind: ['line', 'line', 'int'], sizes: [[2, 3, 4, 5, 6, 7, 8]] }],
    [3, 'Chord shapes', { kind: ['inv', 'inv', 'line', 'int'], sizes: [[2, 3, 4, 5, 6, 7, 8]] }],
    [4, 'Naming the chord in its key', { kind: ['name', 'name', 'inv', 'line', 'int'], sizes: [[2, 3, 4, 5, 6, 7, 8]] }]] },
  ear: { stages: [{ dir: 'up' }, { dir: 'mix' }], help: ['going up', 'up and down'], steps: [
    [0, '2nd, 3rd, 5th, octave', { size: '1' }],
    [0, '4ths and 6ths join in', { size: '2' }],
    [0, '7ths join in', { size: '3' }]] },
  // ABRSM's aural tests ask for two or three time from Grade 1, and four time from Grade 3
  beat: { stages: [{ do: 'all' }, { do: 'one' }, { do: 'drop' }], help: ['tapping every beat', 'tapping only the strong beats', 'accompaniment stops halfway'], steps: [
    [1, 'Two time or three time', { level: '1' }],
    [3, 'Four time joins in', { level: '2' }],
    [4, '6/8 joins in', { level: '3' }]] },
  play: { stages: [{ van: 'off' }, { van: 'on' }], help: ['notes stay', 'notes vanish as you play'], steps: [
    [1, 'One hand, five-finger position', { level: '1', metre: SIMPLE, key: G1KEYS, hands: ['right', 'left'], five: true }],
    [1, 'First minor keys', { level: '1', metre: SIMPLE, key: ['C', 'G', 'F', 'Am', 'Dm', 'Am', 'Dm'], hands: ['right', 'left'], five: true }],
    [2, 'Hands together', { level: '1', metre: SIMPLE, key: ['C', 'G', 'F', 'D', 'Am', 'Dm'], hands: 'both', lh: 'one', five: true }],
    [2, 'Dotted notes, rests, more minor keys', { level: '2', metre: SIMPLE, key: G2KEYS, hands: 'both', lh: 'one', five: true }],
    [2, 'Notes tied over the barline', { level: '2', metre: SIMPLE, key: G2KEYS, hands: 'both', lh: 'one', five: true, ties: true }],
    [3, 'Wider shapes, two-note chords, 3/8', { level: '2', metre: [...SIMPLE, '3/8'], key: G3KEYS, hands: 'both', lh: 'two' }],
    [3, 'Eight bars, semiquavers, left hand moves', { level: 's', metre: [...SIMPLE, '3/8'], key: G3KEYS, hands: 'both', lh: 'move', bars: 8, ties: [true, false, false] }],
    [4, '6/8 joins in', { level: ['2', 's'], metre: ['6/8', '6/8', '3/4', '4/4'], key: G3KEYS, hands: 'both', lh: ['two', 'move'], bars: 8 }],
    [4, 'Upbeats', { level: ['2', 's'], metre: [...SIMPLE, '6/8'], key: G3KEYS, hands: 'both', lh: ['two', 'move'], bars: 8, upbeat: true }],
    [4, 'Notes from outside the key', { level: ['2', 's'], metre: [...SIMPLE, '6/8'], key: G3KEYS, hands: 'both', lh: ['two', 'move'], bars: 8, chrom: true, ties: [true, false, false], upbeat: [true, false] }]] }
};
const OPTOF = { tap: 'tap', hunt: 'hunt', shapes: 'sh', ear: 'ear', beat: 'bt', play: 'pl' };   // activity to its name in the settings
const ACTOF = Object.fromEntries(Object.entries(OPTOF).map(([k, m]) => [m, k]));
const following = k => S.opts[OPTOF[k] + 'auto'] !== 'off';
const topRung = k => STEPS[k].steps.length * STEPS[k].stages.length - 1;
// A rung is one step with one amount of help
const rungAt = (k, r) => { const n = STEPS[k].stages.length, s = Math.floor(r / n); return { step: s, stage: r % n, grade: STEPS[k].steps[s][0], name: STEPS[k].steps[s][1], help: STEPS[k].help[r % n] }; };

// ---- what is remembered ----
// S.prog[k]: { rung: where this activity has got to, from: when it got there (ms), day: last day checked, fresh: day it last moved up }
// S.log: one entry for the first try at each exercise, newest last. { t: ms, k: activity, g: rung, r: 2 secure | 1 nearly | 0 worth
//   revisiting, o: average bar error in beats, s: what to meet again (when r is 0), f: the t of the entry being revisited }
// S.nopiano: the last day marked "No piano today". Everything else is worked out from these, so two devices can be merged.
const LOG_MAX = 1000;
const dayOf = t => dayKey(new Date(t));
const dayAfter = (n, d = new Date()) => { d = new Date(d); d.setHours(12); d.setDate(d.getDate() + n); return dayKey(d); };
const logOf = k => (S.log || []).filter(e => e.k === k);
function prog(k) {
  const all = S.prog = S.prog || {}, p = all[k] = all[k] || {};
  if (!(p.rung >= 0 && p.rung <= topRung(k))) p.rung = Math.max(0, Math.min(topRung(k), Math.floor(p.rung) || 0));
  p.from = p.from || Date.now();
  if (p.day !== dayKey()) { p.day = dayKey(); rollOver(k, p); save(); }
  return p;
}
// How many good days have been had at the present rung, out of how many it takes to move on
function goodDays(k) {
  const p = prog(k), by = {};
  logOf(k).forEach(e => { if (e.g === p.rung && e.t >= p.from) (by[dayOf(e.t)] = by[dayOf(e.t)] || []).push(e.r); });
  return Object.values(by).filter(l => l.reduce((x, y) => x + y, 0) / l.length >= 1.5).length;
}
const needed = (k, rung) => rungAt(k, rung).grade >= 3 ? 3 : 2;
function setRung(p, r) { p.rung = r; p.from = Date.now(); }
// Decided once, at the start of a day, so nothing shifts in the middle of a practice.
function rollOver(k, p) {
  const by = {};
  logOf(k).forEach(e => { if (e.g === p.rung && e.t >= p.from && dayOf(e.t) < dayKey()) (by[dayOf(e.t)] = by[dayOf(e.t)] || []).push(e.r); });
  const avgs = Object.keys(by).sort().map(d => by[d].reduce((x, y) => x + y, 0) / by[d].length), need = needed(k, p.rung);
  if (avgs.filter(a => a >= 1.5).length >= need && p.rung < topRung(k)) { setRung(p, p.rung + 1); p.fresh = dayKey(); }
  else if (p.rung && avgs.length > 1 && avgs.slice(-2).every(a => a < .7)) setRung(p, p.rung - 1);   // eases back without saying so
}
// Things that were hard come back the next day, as a fresh exercise of the same kind. Once secure they return after three more days,
// and after a second secure go they're finished with.
function dueAgain(k) {
  const log = logOf(k), seen = new Set(), p = prog(k);
  return log.filter(e => e.s && !e.f).slice(-30).reverse().filter(e => {
    const id = JSON.stringify([e.g, e.s]); if (seen.has(id)) return false; seen.add(id);
    const back = log.filter(x => x.f === e.t), last = back[back.length - 1] || e;
    let ok = 0; for (let i = back.length - 1; i >= 0 && back[i].r === 2; i--) ok++;
    return ok < 2 && e.g <= p.rung && dayAfter(ok ? 3 : 1, last.t) <= dayKey();
  }).slice(0, 10).reverse();
}

// ---- today's plan ----
const noPiano = () => S.nopiano === dayKey();
// Jumps by ear and Feel the beat take turns: today has whichever was done longer ago, unless only the other has been started
function earOrBeat() {
  const last = k => Object.keys(S.days).filter(d => d < dayKey() && S.days[d][k] > 0).sort().pop() || '', d = S.days[dayKey()] || {};
  if (!d.ear !== !d.beat) return d.ear ? 'ear' : 'beat';
  return last('ear') < last('beat') ? 'ear' : 'beat';
}
// PLAN keeps the same array, with today's counts put into it
function setPlan() {
  const before = Object.keys(S.days).filter(d => d < dayKey()).sort().pop(), missed = !!before && !(S.days[before].play > 0);
  PLAN.splice(0, PLAN.length, ...BASEPLAN.map(x => x.slice()));
  const row = k => PLAN.find(x => x[0] === k), off = earOrBeat() === 'ear' ? 'beat' : 'ear';
  PLAN.splice(PLAN.indexOf(row(off)), 1);
  if (noPiano()) { row('tap')[3] = 5; row('tap')[2] = 'The last two are tunes from your phrases'; PLAN.splice(PLAN.indexOf(row('play')), 1); }
  else if (missed) { row('play')[3] = 3; row('tap')[3] = 2; }      // one extra phrase after time away from the piano, never a backlog
}

// ---- choosing the next exercise ----
const SPEC = {};    // the settings in use for each activity, while it follows the steps
const DID = {};     // exercises finished in this visit, for those that leave no result
function settle(k, rung) {
  const at = rungAt(k, rung), out = {};
  Object.entries({ ...STEPS[k].steps[at.step][2], ...STEPS[k].stages[at.stage] }).forEach(([n, v]) => { out[n] = Array.isArray(v) ? pick(v) : v; });
  return out;
}
// A day goes: something comfortable, something to revisit, then the newest rung. With only two, the first is revisited or comfortable.
function nextSpec(k) {
  if (!following(k)) { SPEC[k] = null; return null; }
  const p = prog(k), today = (S.log || []).filter(e => dayOf(e.t) === dayKey() && (e.k === k || (k === 'tap' && e.k === 'tune'))).length;
  const i = Math.max(today, DID[k + dayKey()] || 0), share = (PLAN.find(x => x[0] === k) || [])[3] || 3;
  if (k === 'tap' && noPiano() && i >= 3) {     // away from the piano: tap the rhythm of a tune from the phrase steps
    const rung = prog('play').rung, tune = settle('play', rung);
    SPEC.tap = { log: 'tune', rung, set: { level: tune.level, metre: tune.metre, pulse: settle('tap', p.rung).pulse, tune } };
    return SPEC.tap.set;
  }
  const due = dueAgain(k), fix = i === (share < 3 ? 0 : 1) && due.length ? due[0] : null;
  const rung = fix ? fix.g : i ? p.rung : Math.max(0, p.rung - 1);
  SPEC[k] = { rung, fix: fix && fix.t, set: Object.assign(settle(k, rung), fix && fix.s) };
  return SPEC[k].set;
}
function finished(k) { const s = SPEC[k]; if (!s || s.fin) return; s.fin = true; DID[k + dayKey()] = (DID[k + dayKey()] || 0) + 1; }

// Called once an exercise has been answered, after done(). o.r: 2 secure, 1 nearly, 0 worth revisiting. o.self: she judged it herself.
function outcome(k, o) {
  if (typeof accuracyStars === 'function') accuracyStars(k, o);
  const s = SPEC[k];
  if (!s || s.seen || ![0, 1, 2].includes(o.r)) return;
  s.seen = true;      // the first try is the reading; repeats are practice
  const log = S.log || [], last = log[log.length - 1], e = { t: Math.max(Date.now(), last ? last.t + 1 : 0), k: s.log || k, g: s.rung, r: o.r };
  if (typeof o.off === 'number') e.o = Math.round(o.off * 100) / 100;
  if (s.fix) e.f = s.fix; else if (o.r === 0 && !s.log) e.s = revisit(k, s.set, o);
  S.log = [...log, e].slice(-LOG_MAX);
  save();
}
// The part of an exercise worth meeting again
function revisit(k, set, o) {
  if (k === 'tap' || k === 'hunt') return { metre: set.metre, level: set.level };
  if (k === 'beat') return { metre: o.tag };
  if (k === 'play') return { metre: set.metre, level: set.level, key: set.key, hands: set.hands };
  const [a, b] = String(o.tag || '').split(':');
  if (k === 'shapes') return b ? { kind: a, ans: b } : { kind: set.kind };
  return +b ? { jump: +b, dir: a === 'down' ? 'down' : 'up' } : { dir: set.dir };
}

// ---- settings: follow the steps, or choose by hand ----
const STILL = { tap: ['bpm'], hunt: [], sh: ['clef'], ear: ['kind', 'voice'], bt: [], pl: ['goes', 'bpm'] };   // settings that stay open while following
function stepOpts(m) {
  const k = ACTOF[m], on = following(k), sel = (id, lab, list, v) => `<label>${lab}<select id="${m}-${id}">${list.map(([x, t]) => `<option value="${x}"${String(x) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  return sel('auto', 'Level', [['on', 'Moves on with me'], ['off', 'I’ll choose']], on ? 'on' : 'off') +
    (on ? sel('step', 'Step', STEPS[k].steps.map((s, i) => [i, `${i + 1}. ${s[1]}`]), rungAt(k, prog(k).rung).step) : '');
}
function setStep(m, v) { const k = ACTOF[m]; setRung(prog(k), +v * STEPS[k].stages.length); save(); }

// ---- progress page ----
const dayDate = d => { const [y, m, n] = d.split('-'); return new Date(y, m - 1, n); };
const sayDate = d => dayDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
function practised(n) { let c = 0; for (let i = 0; i < n; i++) if (S.days[dayAfter(-i)]) c++; return c; }
// Like with like: the earliest and latest results on one rung, so moving up never looks like getting worse.
function compare(k) {
  const by = {};
  logOf(k).forEach(e => {
    const days = by[e.g] = by[e.g] || {}, a = days[dayOf(e.t)] = days[dayOf(e.t)] || [0, 0, 0, 0];
    a[0] += e.r; a[1]++; if (e.o >= 0) { a[2] += e.o; a[3]++; }
  });
  const sum = (list, i) => list.reduce((t, a) => t + (a[i] || 0), 0);
  const ready = Object.entries(by).map(([r, box]) => { const days = Object.keys(box).sort().map(d => box[d]); const h = Math.min(5, Math.floor(days.length / 2)); return { rung: +r, days: days.length, then: days.slice(0, h), now: days.slice(days.length - h) }; })
    .filter(x => x.then.length && sum(x.then, 1) >= 3 && sum(x.now, 1) >= 3);
  if (!ready.length) return null;
  const x = ready.sort((a, b) => b.days - a.days || b.rung - a.rung)[0], rate = l => sum(l, 0) / sum(l, 1) / 2, err = l => sum(l, 3) ? sum(l, 2) / sum(l, 3) : null;
  return { rung: x.rung, then: rate(x.then), now: rate(x.now), offThen: err(x.then), offNow: err(x.now) };
}
function sayNext(k, rung) {
  const need = needed(k, rung), got = Math.min(goodDays(k), need);
  if (rung === topRung(k)) return 'This is the top step.';
  const at = rungAt(k, rung), nx = rungAt(k, rung + 1), what = nx.step === at.step ? nx.help : nx.name.charAt(0).toLowerCase() + nx.name.slice(1);
  return `${got === need ? 'Ready to move on next time you practise' : `${got} of ${need} good days`}. Next: ${what}.`;
}
function sayChange(k) {
  const c = compare(k);
  if (!c) return 'A few more days and there will be something to compare.';
  const at = rungAt(k, c.rung), where = `On step ${at.step + 1}${at.help ? ', ' + at.help : ''}: `, ten = x => Math.round(x * 10);
  if (c.offThen != null && c.offNow != null) {
    const q = x => x.toFixed(1), less = c.offThen - c.offNow;
    return where + (less >= .1 ? `your bars used to wander by ${q(c.offThen)} of a beat. Now it’s ${q(c.offNow)}.` : less <= -.1 ? `bars are wandering a little more than at first, ${q(c.offNow)} of a beat. A slower speed can help.` : `your bars are about as even as when you began, within ${q(c.offNow)} of a beat.`);
  }
  const a = ten(c.then), b = ten(c.now);
  return where + (b > a ? `about ${a} in 10 went well at first, about ${b} in 10 now.` : b < a ? `about ${a} in 10 went well at first, ${b} in 10 lately. It will come round again until it settles.` : `holding steady, with about ${b} in 10 going well.`);
}
function showProgress() {
  const first = Object.keys(S.days).sort()[0], today = new Date(), back = (today.getDay() + 6) % 7 + 21, total = Object.keys(S.days).length;
  const cells = Array.from({ length: 28 }, (_, i) => { const d = dayAfter(i - back), on = !!S.days[d]; return `<i class="${on ? 'f' : ''}${d === dayKey() ? ' now' : ''}${d > dayKey() ? ' later' : ''}"></i>`; }).join('');
  const four = practised(28);
  $('prDays').innerHTML = `<div class="month" role="img" aria-label="Practised on ${four} of the last 28 days">${'MTWTFSS'.split('').map(x => `<b>${x}</b>`).join('')}${cells}</div>
    <div><p class="msg">${four ? `${four} ${four === 1 ? 'day' : 'days'} in the last four weeks` : 'Nothing in the last four weeks yet'}</p><p class="soft">${first ? `${total} ${total === 1 ? 'day' : 'days'} altogether, since ${sayDate(first)}. Missed days don’t take anything away.` : 'Each day you practise fills in a circle.'}</p></div>`;
  $('prList').innerHTML = BASEPLAN.map(([k, t]) => {
    const p = prog(k), at = rungAt(k, p.rung), n = STEPS[k].steps.length;
    return `<div class="prog"><h2>${t}</h2><div class="rungs" role="img" aria-label="Step ${at.step + 1} of ${n}">${STEPS[k].steps.map((_, i) => `<i style="--f:${i < at.step ? 100 : i > at.step ? 0 : (at.stage + .5) / STEPS[k].stages.length * 100}%"></i>`).join('')}</div>
      <p><b>Step ${at.step + 1} of ${n}:</b> ${at.name}${at.help ? ', ' + at.help : ''}.${at.grade ? ` <span class="soft">About Grade ${at.grade}.</span>` : ''}</p>${following(k) ? `<p>${sayNext(k, p.rung)}</p>` : ''}<p class="soft">${following(k) ? sayChange(k) : 'You’re choosing the level yourself, so steps are paused.'}</p></div>`;
  }).join('');
}
// What has just moved on, for the first page
function news() {
  return BASEPLAN.filter(([k]) => following(k) && prog(k).fresh === dayKey()).map(([k, t]) => { const at = rungAt(k, prog(k).rung); return `${t}: ${at.stage ? at.help : at.name.charAt(0).toLowerCase() + at.name.slice(1)}`; });
}
