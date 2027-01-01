const $ = id => document.getElementById(id);
const KEY = 'earworm-v1';
let S = { opts: {}, days: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('barline-v1')) || {}); } catch (e) {}
const save = () => { syncSoon(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// r: { mark } may carry the result; calling outcome() afterwards does the same
const done = (k, r) => { const d = S.days[dayKey()] = S.days[dayKey()] || {}; d[k] = (d[k] || 0) + 1; save(); earn(k, d[k]); finished(k); paintOnward(k); paintNav(); if (r && r.mark != null) outcome(k, { ...r, r: r.mark }); return d[k]; };

// How an exercise went, for choosing what comes next: r is 2 secure, 1 nearly, 0 worth another visit
const report = (k, o) => { if (typeof outcome === 'function') outcome(k, o); };

// ---- options ----
const SPEED = [['50', 'Slow'], ['66', 'Steady'], ['84', 'Brisk']];
const RLEVEL = [['1', 'Crotchets, quavers, minims'], ['2', 'Add dotted notes and rests'], ['s', 'Add simple semiquavers'], ['3', 'Add semiquavers and off-beats']];
const METRE = [['mix', 'Mixed'], ['2/4', '2/4'], ['3/4', '3/4'], ['4/4', '4/4'], ['3/8', '3/8'], ['6/8', '6/8']];
const OPTS = {
  tap: [['metre', 'Time', METRE], ['level', 'Notes', RLEVEL], ['bpm', 'Speed', SPEED], ['pulse', 'Pulse', [['all', 'Every beat'], ['one', 'Beat one only'], ['fade', 'Goes silent halfway']]]],
  hunt: [['metre', 'Time', METRE], ['level', 'Notes', RLEVEL]],
  sh: [['kind', 'Practise', [['int', 'Intervals'], ['inv', 'Chord shapes'], ['line', 'Scale or arpeggio?'], ['name', 'Name the chord']]], ['clef', 'Clef', [['both', 'Both'], ['treble', 'Treble'], ['bass', 'Bass']]], ['look', 'Look for', [['0', 'As long as you like'], ['3', '3 seconds'], ['1', '1 second']]]],
  ear: [['kind', 'Practise', [['both', 'Name it, then sing it'], ['name', 'Just name it'], ['sing', 'Sing it from the notes']]], ['size', 'Jumps', [['1', '2nd, 3rd, 5th, octave'], ['2', 'Add 4ths and 6ths'], ['3', 'Add 7ths']]], ['dir', 'Direction', [['up', 'Up'], ['down', 'Down'], ['mix', 'Mixed']]], ['voice', 'Singing range', [['mid', 'Middle (D to E♭)'], ['low', 'Lower (C to C)'], ['high', 'Higher (F to F)']]]],
  bt: [['level', 'Choose from', [['1', 'Two or three time'], ['2', 'Add four time'], ['3', 'Add 6/8']]], ['do', 'Tap', [['all', 'Every beat'], ['one', 'Only the strong beats'], ['drop', 'Accompaniment stops halfway']]]],
  pl: [['goes', 'Goes', [['aw', 'Alone, then with the app'], ['wa', 'With the app, then alone'], ['a', 'Alone only']]], ['hands', 'Hands', [['right', 'Right'], ['left', 'Left'], ['both', 'Together']]], ['metre', 'Time', METRE], ['level', 'Notes', RLEVEL], ['key', 'Key', [['mix', 'Mixed'], ...Object.keys(KEYS).map(k => [k, keyName(k)])]], ['bpm', 'Speed', SPEED], ['van', 'Bars', [['off', 'Stay visible'], ['on', 'Vanish as you play']]]]
};
const FIRST = { bpm: '66', level: '1' };
// While an activity follows the steps, its exercise's own settings win over the saved ones
const opt = (m, k) => { const at = SPEC[ACTOF[m]]; if (at && k in at.set) return at.set[k]; const [, , list] = OPTS[m].find(o => o[0] === k), v = S.opts[m + k]; return list.some(x => x[0] === v) ? v : FIRST[k] || list[0][0]; };
function showOpts(m, changed) {
  const open = following(ACTOF[m]) ? OPTS[m].filter(o => STILL[m].includes(o[0])) : OPTS[m];
  $(m + 'Opts').innerHTML = stepOpts(m) + open.map(([k, lab, list]) => `<label>${lab}<select id="${m}-${k}">${list.map(([v, t]) => `<option value="${v}"${opt(m, k) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('');
  $(m + 'Opts').onchange = e => { const k = e.target.id.split('-')[1]; if (k === 'step') setStep(m, e.target.value); else S.opts[m + k] = e.target.value; save(); changed(k); if (k === 'auto') { showOpts(m, changed); $(m + '-auto').focus(); } };
}
const metreOf = m => { const v = opt(m, 'metre'); return v === 'mix' ? pick(opt(m, 'level') === '1' ? ['2/4', '3/4', '4/4'] : ['2/4', '3/4', '4/4', '6/8']) : v; };

// ---- pulse and timed runs ----
// The first touch wakes the sound up, so the first click or note isn't late
['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, () => audio(), { once: true, capture: true }));
// Keeps the line being played, and the one after it, on the screen above the buttons
function keepInView(el, d, bar) {
  const line = bar < 0 ? 0 : d.lineOf[bar], top = el.querySelector('svg').getBoundingClientRect().top, dock = el.closest('section').querySelector('.dock'), high = d.sysH * d.scale;
  const a = top + line * high, z = top + Math.min(line + 2, d.lineOf[d.lineOf.length - 1] + 1) * high;
  if (a < 0 || z > innerHeight - dock.offsetHeight) scrollTo({ top: scrollY + a - 8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
let run = null;
function stopRun() { if (!run) return; cancelAnimationFrame(run.raf); hush(); document.body.classList.remove('running'); document.querySelectorAll('.beats .on').forEach(d => d.classList.remove('on')); const r = run; run = null; r.onstop && r.onstop(); }
function beatsRow(id, metre) { $(id).innerHTML = Array.from({ length: METRES[metre].n }, (_, i) => `<i class="${i ? '' : 'one'}">${i + 1}</i>`).join(''); }
const clockGap = () => performance.now() / 1000 - AC.currentTime;
// Seconds since bar 1 began, as the player heard it, for something that happened at ms
const runTime = (ms, r = run) => heardAt(ms) - r.start;
// Keep the screen on during a run: nothing touches it while someone is at the piano
let awake = null, sleepTimer = 0;
async function stayAwake() {
  clearTimeout(sleepTimer); sleepTimer = setTimeout(() => { if (awake) awake.release(); awake = null; }, 120000);
  if (awake && !awake.released) return;
  try { awake = await navigator.wakeLock.request('screen'); } catch (e) {}
}
// For the "fixing problems" note on the Connect piano page
let lastRun = '';
const noteRun = (r, how) => { lastRun = `Last run ended ${how}. Sound: ${AC.state}, reported delay ${(AC.outputLatency || 0).toFixed(2)} s, behind by ${(clockGap() - r.base).toFixed(2)} s.`; };
// Counts in one bar, then runs the bars. pulse: all | one | fade | none. lead: false starts with no count-in
function startRun({ metre, bars, bpm, pulse, beatsId, lead = true, onbar, onend, onstop }) {
  stopRun(); audio(); hush(); stalled = null;
  const m = METRES[metre], beat = 60 / bpm, barT = beat * m.n, tick = beat / m.beat;
  const t0 = AC.currentTime + .25, start = lead ? t0 + barT : t0, dots = beatsId ? [...$(beatsId).children] : [];
  const heard = (b, i) => b < 0 || pulse === 'all' || (pulse === 'one' && !i) || (pulse === 'fade' && b < bars / 2);
  for (let b = lead ? -1 : 0; b < bars; b++) for (let i = 0; i < m.n; i++) if (heard(b, i)) click(start + (b * m.n + i) * beat, !i);
  const me = run = { start, beat, barT, tick, onstop, taps: [], base: clockGap(), byClock: false };
  let shown = -2, was = AC.currentTime;
  document.body.classList.add('running');
  stayAwake();
  (function frame() {
    if (run !== me) return;
    // The sound's own clock leads. If it stalls, which phones can do, the run carries on by the device's clock so that it always ends.
    if (!me.byClock) {
      if (clockGap() - me.base > 1) { me.byClock = true; stalled = me.base; hush(); AC.resume(); }
      else if (AC.currentTime > was && AC.currentTime < t0 + barT) me.base = clockGap();   // sound can be slow to start
      was = AC.currentTime;
    }
    const pos = runTime(performance.now(), me) / beat, n = Math.floor(pos + 1e-3), b = Math.floor(n / m.n), i = ((n % m.n) + m.n) % m.n;
    dots.forEach((d, k) => d.classList.toggle('on', pos >= -m.n && k === i && pos - n < .6 && b < bars && heard(b, i)));
    if (b !== shown && b >= -1 && b < bars) { shown = b; onbar && onbar(b); }
    if (pos >= bars * m.n + .4) { dots.forEach(d => d.classList.remove('on')); run = null; document.body.classList.remove('running'); noteRun(me, me.byClock ? 'by the clock, because the sound stalled' : 'normally'); onend(me); return; }
    me.raf = requestAnimationFrame(frame);
  })();
  return me;
}
function hearRhythm(notes, metre, bpm, up) {
  stopRun(); audio(); hush();
  const m = METRES[metre], tick = 60 / bpm / m.beat; let t = AC.currentTime + .15;
  for (let i = 0; i < notes.length * m.n; i++) click(t + i * m.beat * tick, i % m.n === 0);
  if (up) t += (m.bar - up) * tick;
  const all = notes.flat();
  all.forEach((x, i) => {
    let d = x.d; for (let j = i + 1; all[j] && all[j].tie; j++) d += all[j].d;
    if (!x.rest && !x.tie) piano(67, t, d * tick * .8);
    t += x.d * tick;
  });
}
function hearStaves(ph, bpm) {
  stopRun(); audio(); hush();
  const tick = 60 / bpm / METRES[ph.metre].beat;
  playStaves(ph, AC.currentTime + .15 - (ph.upbeat ? METRES[ph.metre].bar - ph.upbeat : 0) * tick, tick);
}
function playStaves(ph, t0, tick) {
  ph.staves.forEach((s, k) => {
    let t = t0 + (ph.upbeat ? METRES[ph.metre].bar - ph.upbeat : 0) * tick; const all = s.bars.flat();
    all.forEach((x, i) => {
      let d = x.d; for (let j = i + 1; all[j] && all[j].tie; j++) d += all[j].d;
      if (!x.rest && !x.tie) noteMidis(x, ph.key).forEach(p => piano(p, t, d * tick * .9, k ? .11 : .2));
      t += x.d * tick;
    });
  });
}

// ---- tap the rhythm ----
let T = null;
function newTap() { stopRun(); const want = nextSpec('tap') || {}, metre = metreOf('tap');
  // notes and up are what is written; bars is the same thing in time, for judging
  T = { metre, ...rhythmNotes(metre, opt('tap', 'level'), want) };
  if (want.tune) {      // no piano today: a tune to read, one hand, tapping its rhythm
    const { hands } = want.tune, ph = makePhrase({ ...want.tune, hands: hands === 'both' ? 'right' : hands, bars: 4 });
    T.ph = { ...ph, labels: null }; T.notes = ph.staves[0].bars; T.up = ph.upbeat;
  }
  T.bars = timed(T.notes, metre, T.up); T.counted = T.helped = false;
  const extra = [T.notes.flat().some(x => x.tie) && 'A curved line ties two notes into one: tap once and hold.', T.up && sayUpbeat(metre)].filter(Boolean).join(' ');
  $('tapLead').textContent = T.ph ? 'This one is a tune. Hear it in your head as you tap its rhythm. ' + extra : (extra || 'Count the beats in your head, not the notes. Every bar should last the same time.') + ' Hold each note down for as long as it lasts.';
  $('tapOut').textContent = ''; drawTap(); }
const sayUpbeat = metre => `It starts with an upbeat: after the count-in, let one more bar go by and come in near the end of it, on ${metre === '6/8' ? 'the last quaver' : METRES[metre].word === 'quaver' ? 'quaver ' + METRES[metre].n : 'beat ' + METRES[metre].n}.`;
const barName = (i, up) => up ? (i ? 'Bar ' + i : 'Upbeat') : 'Bar ' + (i + 1);
function drawTap() { T.drawn = drawMusic($('tapStave'), T.ph || { staves: rhythmStaves(T.notes), metre: T.metre, upbeat: T.up }); beatsRow('tapBeats', T.metre); paintCounts(); }
// The counting under the notes, for anyone who wants it. A rhythm read with it showing counts as nearly there, like a clue in Spot the shape.
function paintCounts() {
  const svg = $('tapStave').querySelector('svg'), { notes, lineOf, sysH } = T.drawn;
  svg.querySelectorAll('.count').forEach(t => t.remove());
  $('tapCount').textContent = T.counted ? 'Hide the counting' : 'Show the counting';
  if (!T.counted) return;
  T.notes.forEach((b, i) => Feedback.counts(b.map(x => x.d), T.metre, T.up && !i ? METRES[T.metre].bar - T.up : 0).forEach((c, j) => {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'), n = notes[i][j];
    Object.entries({ class: 'count', x: n.getAbsoluteX() + 1, y: lineOf[i] * sysH + (T.ph ? 128 : 79), 'font-size': 14, 'font-family': 'Lexend,sans-serif', 'font-weight': 600, fill: '#1c6f84' }).forEach(([k, v]) => t.setAttribute(k, v));
    t.textContent = c; svg.append(t);
  }));
}
$('tapCount').onclick = () => { T.counted = !T.counted; paintCounts(); };
function tapResult(r) {
  if (!r.taps.length) { $('tapOut').innerHTML = '<p class="msg">No taps came through. Have another go.</p>'; return; }
  const j = Feedback.judgeTaps(T.bars, T.metre, r.taps, r.beat, { notes: T.notes, ends: r.ends || [] }), count = done('tap');
  report('tap', { r: T.helped ? Math.min(1, j.mark) : j.mark, tag: T.metre, off: j.off, level: opt('tap', 'level'), pulse: opt('tap', 'pulse'), bars: T.bars });
  keptGoing(r.taps, j.want, r.barT * (T.bars.length - 1) - r.beat, count);
  const lost = j.rows.some(x => x.off == null), worst = j.rows.reduce((a, x, i) => x.off != null && (a < 0 || Math.abs(x.off) > Math.abs(j.rows[a].off)) ? i : a, -1), w = j.rows[worst];
  let msg, tip;
  if (!j.bad.length) { msg = 'Every bar came out even.'; tip = !j.slips ? pulseTip() : 'A note or two went missing or crept in, but you held the beat, which matters more.';
    tip += ' ' + Feedback.holdTip(j, T.metre, i => T.up && !i ? 'the upbeat' : barName(i, T.up).toLowerCase()); }   // one thing at a time: note lengths wait until the bars are even
  else if (w && Math.abs(w.off) >= Feedback.EVEN) {
    msg = `${T.up && !worst ? 'The upbeat' : barName(worst, T.up)} came out about ${Feedback.amount(w.off, T.metre)} ${w.off < 0 ? 'short' : 'long'}.`;
    tip = Feedback.culprit(w, T.metre) + ' ' + (w.off < 0 ? 'Keep saying the numbers through the longer notes.' : 'Say the numbers out loud and let the beat carry you past it.');
  } else if (lost) { msg = 'Some bars had no clear start.'; tip = 'Aim to land the first tap of every bar, even if the notes in between go astray.'; }
  $('tapOut').innerHTML = `<p class="msg">${msg}</p><p class="soft">${tip}</p>${Feedback.tapPicture(j, T.metre, T.notes, i => barName(i, T.up))}<div class="row"><button id="tapMine">Hear your taps with the beat</button><button id="tapAgain">Same rhythm again</button><button id="tapOn">New rhythm</button></div>`;
  const { bars, metre } = T, bpm = 60 / r.beat;
  $('tapMine').onclick = () => Feedback.hearTaps(bars, metre, bpm, r.taps, r.ends);
  $('tapAgain').onclick = () => { scrollTo(0, 0); $('tapGo').click(); };
  $('tapOn').onclick = () => { scrollTo(0, 0); newTap(); };
  $('tapOut').scrollIntoView({ block: 'nearest' });
}
const pulseTip = () => following('tap') ? 'You held the beat from start to finish.' : ({ all: 'Ready for less help? Try the pulse on beat one only.', one: 'Next, try the pulse that goes silent halfway.', fade: 'You kept it going in silence. That’s the beat living in your head.' })[opt('tap', 'pulse')];
$('tapGo').onclick = () => {
  if (run) return stopRun();
  $('tapOut').textContent = ''; $('tapGo').textContent = 'Stop'; T.helped = T.counted;
  const reset = () => { $('tapGo').textContent = 'Count me in'; };
  startRun({ metre: T.metre, bars: T.bars.length, bpm: +opt('tap', 'bpm'), pulse: opt('tap', 'pulse'), beatsId: 'tapBeats', onbar: b => keepInView($('tapStave'), T.drawn, b), onstop: reset, onend: r => { reset(); tapResult(r); } });
};
const onPad = () => !$('tap').hidden ? $('pad') : !$('beat').hidden && !$('btPad').hidden ? $('btPad') : null;   // the pad on the page, if there is one
// Presses still down, by finger or key. Each is a function to call with the time it was let go, or null if that isn't known.
const presses = new Map();
function letGo(id, ms) { const f = presses.get(id); if (f) { presses.delete(id); f(ms); } }
function tapped(e, id) {
  const p = onPad(); let quiet = null;
  letGo(id, null); p.classList.add('hit');
  presses.set(id, () => { if (!presses.size) p.classList.remove('hit'); if (quiet) quiet(); });
  audio(); if (p === $('pad')) quiet = pianoDown(67); else click(AC.currentTime, false);   // a tap that won't clash with the tune
  if (!run) return;
  const t = heardAt(e.timeStamp) - run.start;
  if (t <= -run.beat * .5) return;
  const r = run, n = r.taps.push(t) - 1, up = presses.get(id);
  r.ends = r.ends || []; r.ends[n] = null;
  presses.set(id, ms => { up(ms); if (ms != null && run === r) r.ends[n] = Math.max(t, typeof runTime === 'function' ? runTime(ms, r) : heardAt(ms) - r.start); });
}
['pad', 'btPad'].forEach(id => {
  $(id).addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); tapped(e, e.pointerId); });
  // Holding a note is not a long press: no menu, and no buzz from the phone
  $(id).addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  $(id).addEventListener('contextmenu', e => e.preventDefault());
});
addEventListener('pointerup', e => letGo(e.pointerId, e.timeStamp));
addEventListener('pointercancel', e => letGo(e.pointerId, null));
addEventListener('blur', () => [...presses.keys()].forEach(id => letGo(id, null)));
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || !onPad() || /SELECT/.test(e.target.tagName)) return;
  if (!run && e.target.tagName === 'BUTTON' && e.target !== onPad()) return;
  e.preventDefault(); if (!e.repeat) tapped(e, 'space');
});
document.addEventListener('keyup', e => { if (e.code === 'Space') letGo('space', e.timeStamp); if (e.code === 'Space' && run && onPad()) e.preventDefault(); });
$('tapHear').onclick = () => T.ph ? hearStaves(T.ph, +opt('tap', 'bpm')) : hearRhythm(T.notes, T.metre, +opt('tap', 'bpm'), T.up);
$('tapNew').onclick = newTap;

// ---- find the barlines ----
let H = null;
function newHunt() {
  stopRun(); hush();
  const want = nextSpec('hunt') || {}, metre = metreOf('hunt'), { notes, up } = rhythmNotes(metre, opt('hunt', 'level'), { ...want, inside: true });
  notes.length = 3; const bars = notes.map(b => b.map(x => x.rest ? -x.d : x.d));
  H = { metre, notes, up, bars, on: new Set(), checked: false };
  $('huntAsk').textContent = `The time signature is ${metre}: ${metre === '6/8' ? 'two dotted-crotchet beats' : METRES[metre].n + ` ${METRES[metre].word} beats`} in every bar. ${up ? `It starts with an upbeat of ${Feedback.total(up / (METRES[metre].beat === 6 ? 2 : METRES[metre].beat), metre)}, which comes before the first barline. ` : ''}${notes.flat().some(x => x.tie) ? 'Tied notes still count for their full length. ' : ''}Tap to add the two missing barlines.`;
  $('huntOut').textContent = ''; $('huntGo').textContent = 'Check'; drawHunt();
}
function drawHunt() {
  const el = $('huntStave'), W = el.clientWidth, narrow = W < 560, flat = H.notes.flat();
  // Split into equal-sized pieces that are NOT the bars, so the spacing gives nothing away
  const rows = narrow ? 2 : 1, per = Math.ceil(flat.length / rows), pieces = [];
  for (let i = 0; i < flat.length; i += per) pieces.push(flat.slice(i, i + per));
  const d = drawMusic(el, { staves: rhythmStaves(pieces), metre: H.metre, perLine: 1, noBars: true });
  const notes = d.notes.flat(), box = el.querySelector('svg').getBoundingClientRect(), host = el.getBoundingClientRect(), dx = box.left - host.left;
  notes.forEach((n, i) => {
    if (!i) return;
    const row = Math.floor(i / per), x = n.getAbsoluteX() + dx, prev = i % per ? notes[i - 1].getAbsoluteX() + dx : x - 44, b = document.createElement('button');
    const w = Math.min(44, x - prev + 6);
    b.className = 'gap'; b.dataset.i = i; b.style.cssText = `left:${(i % per ? (x + prev) / 2 + 6 : x - 20) - 22}px;top:${row * 92 - 22}px;${w < 44 ? `clip-path:inset(0 ${(44 - w) / 2}px)` : ''}`;
    b.setAttribute('aria-label', 'Barline before note ' + (i + 1)); b.setAttribute('aria-pressed', H.on.has(i));
    b.onclick = () => { if (H.checked) return; H.on.has(i) ? H.on.delete(i) : H.on.add(i); H.sums = null; paintHunt(); };
    el.append(b);
  });
  H.spots = notes.map((n, i) => ({ x: n.getAbsoluteX() + dx, row: Math.floor(i / per) }));
  paintHunt();
}
const huntKey = () => { let s = 0; return H.bars.slice(0, -1).map(b => s += b.length); };
function paintHunt() {
  const right = huntKey();
  document.querySelectorAll('.gap').forEach(b => { const i = +b.dataset.i, on = H.on.has(i); b.setAttribute('aria-pressed', on); b.className = 'gap' + (on ? ' on' : '') + (H.checked && right.includes(i) ? ' miss' : '') + (H.checked && on && !right.includes(i) ? ' bad' : ''); });
  const flat = H.bars.flat(), m = H.metre;
  if (H.checked) Feedback.markBars($('huntStave'), H.spots, Feedback.segments(flat, right, m, H.up), m, H.bars.flatMap((b, i) => Feedback.counts(b, m, H.up && !i ? METRES[m].bar - H.up : 0)), (s, i) => H.up && !i ? '' : barName(i, H.up));
  else Feedback.markBars($('huntStave'), H.spots, H.sums || [], m, null, s => Feedback.total(s.size, m));
}
$('huntGo').onclick = () => {
  if (H.checked) return newHunt();
  if (!H.on.size) { $('huntOut').innerHTML = '<p class="msg">Tap between two notes to add a barline.</p>'; return; }
  const right = huntKey(), ok = H.on.size === right.length && right.every(i => H.on.has(i)), m = H.metre;
  if (!ok && !H.tried) {   // show what her own bars add up to, then one more try
    const sums = H.sums = Feedback.segments(H.bars.flat(), H.on, m, H.up), i = sums.findIndex(s => s.size !== s.need), need = i < 0 ? '' : Feedback.total(sums[i].need, m);
    H.tried = true; paintHunt();
    $('huntOut').innerHTML = i < 0 ? '' : `<p class="msg">${H.up && !i ? 'The upbeat' : barName(i, H.up)} adds up to ${Feedback.total(sums[i].size, m)}. It needs ${need}.</p><p class="soft">${H.on.size !== right.length ? 'There should be two barlines. ' : ''}Move a line by tapping it off and tapping a new place, then check again.</p>`;
    $('huntGo').textContent = 'Check again'; return;
  }
  H.checked = true; done('hunt'); report('hunt', { r: ok ? (H.tried ? 1 : 2) : 0, tag: m, level: opt('hunt', 'level'), bars: H.bars }); paintHunt();
  $('huntOut').innerHTML = ok ? '<p class="msg">Yes, every bar adds up.</p><p class="soft">Hear it, and say the numbers along with the strong beats.</p>' : '<p class="msg">Here is where they go: the blue lines.</p><p class="soft">Follow the numbers under the notes. Each bar starts again from one.</p>';
  $('huntGo').textContent = 'Next one';
};
$('huntHear').onclick = () => hearRhythm(H.notes, H.metre, 66, H.up);

// ---- connect piano ----
// Web MIDI: needs https, Chrome or Edge, and the player's permission. Notes stay on the device.
const PN = { access: null, asking: false, error: '', held: new Map(), log: [], heard: false };
const KEYNAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const pitchName = m => KEYNAMES[m % 12] + (Math.floor(m / 12) - 1);   // middle C is C4
const pianos = () => PN.access ? [...PN.access.inputs.values()].filter(i => i.state === 'connected' && !/midi through/i.test(i.name || '')) : [];
function pianoMessage(e) {
  const [status, note, speed] = e.data, kind = status & 0xf0;
  if (kind !== 0x90 && kind !== 0x80) return;
  const id = e.target.id + ':' + (status & 15) + ':' + note;   // a layered sound can send one key on two channels
  if (kind === 0x90 && speed) {
    if (![...PN.held.values()].includes(note)) { PN.log.push(note); PN.log = PN.log.slice(-12); if (PN.take) PN.take(note, e.timeStamp); }
    PN.held.set(id, note); PN.heard = true; PN.skew = Math.round(performance.now() - e.timeStamp);
  } else {
    PN.held.delete(id);
    if (PN.lift && ![...PN.held.values()].includes(note)) PN.lift(note, e.timeStamp);
  }
  if (!$('piano').hidden) paintPiano();
}
function listenToPianos() {
  const on = pianos();
  on.forEach(i => { i.onmidimessage = pianoMessage; });
  [...PN.held.keys()].forEach(k => { if (!on.some(i => k.startsWith(i.id + ':'))) PN.held.delete(k); });   // unplugged mid-note
  if (!on.length) PN.heard = false;
  paintPlayPiano();
  if (!$('piano').hidden) paintPiano();
}
async function connectPiano() {
  if (PN.asking) return;
  PN.error = '';
  if (!navigator.requestMIDIAccess) PN.error = isSecureContext ? 'browser' : 'secure';
  else if (!PN.access) {
    PN.asking = true; paintPiano();
    try { PN.access = await navigator.requestMIDIAccess(); PN.access.onstatechange = listenToPianos; }
    catch (e) { PN.error = e.name === 'NotAllowedError' || e.name === 'SecurityError' ? (window.top !== window ? 'framed' : 'blocked') : 'failed'; }
    PN.asking = false;
  }
  listenToPianos();
}
const PNSAY = {
  browser: ['This browser can’t read a piano.', 'Open Earworm in Chrome on a Chromebook, Android phone or computer. Chrome on an iPhone or iPad won’t work.'],
  secure: ['This page isn’t on a secure address.', 'Open it from an address that starts with https.'],
  framed: ['The piano is blocked inside this preview.', 'Open Earworm at its own web address instead.'],
  blocked: ['The browser hasn’t been allowed to use the piano.', 'Press Connect again and choose Allow. If it doesn’t ask, press the icon to the left of the web address, allow MIDI devices, then reload the page.'],
  failed: ['The device couldn’t start its piano connection.', 'Unplug the cable, plug it back in, then reload the page.']
};
function paintPiano() {
  const on = pianos(), say = PN.error ? PNSAY[PN.error]
    : PN.asking ? ['Waiting for permission.', 'Choose Allow when the browser asks about MIDI devices.']
    : !PN.access ? null
    : !on.length ? ['No piano found yet.', 'Check that the piano is on and the cable is pushed in at both ends. It will show here by itself. If it doesn’t, look for a “USB Driver” setting on the piano and choose “Generic”, then switch the piano off and on.']
    : PN.heard ? ['The piano is connected.', ''] : ['Piano found. Play any note.', 'If nothing shows, unplug the cable, plug it back in and try again.'];
  const names = on.map(i => i.name).filter(Boolean).join(', ');
  $('pnOut').innerHTML = say ? '<p class="msg"></p><p class="soft"></p>' : '';
  if (say) { $('pnOut').firstChild.textContent = say[0]; $('pnOut').lastChild.textContent = (names ? names + '. ' : '') + say[1]; }
  $('pnGo').parentNode.hidden = PN.asking || !!PN.access;
  $('pnCard').hidden = !on.length;
  $('pnFix').textContent = [lastRun || 'No run since the app was opened.', PN.skew == null ? '' : `Piano keys stamped ${PN.skew} ms before they arrived.`].join(' ');
  const held = [...new Set(PN.held.values())].sort((a, b) => a - b);
  $('pnNow').textContent = held.map(pitchName).join('  ') || '–';
  $('pnLog').textContent = PN.log.length ? 'Last notes: ' + PN.log.map(pitchName).join(' ') : 'C4 is middle C.';
  if (!$('pnKeys').children.length) drawKeys();
  [...$('pnKeys').children].forEach(k => k.classList.toggle('on', held.includes(+k.dataset.m)));
}
function drawKeys() {
  let white = 0, h = ''; const w = 100 / 52;
  for (let m = 21; m <= 108; m++) {
    const black = [1, 3, 6, 8, 10].includes(m % 12);
    h += `<i data-m="${m}" class="${black ? 'bl' : m === 60 ? 'mid' : ''}" style="left:${(black ? white - .32 : white) * w}%;width:${(black ? .64 : 1) * w}%"></i>`;
    if (!black) white++;
  }
  $('pnKeys').innerHTML = h;
}
$('pnGo').onclick = connectPiano;
function showPiano() { paintPiano(); rejoinPiano(); }
async function rejoinPiano() {
  if (PN.access || !navigator.permissions) return;
  // Already allowed on an earlier visit: connect without another press
  try { if ((await navigator.permissions.query({ name: 'midi' })).state === 'granted') connectPiano(); } catch (e) {}
}

// ---- shapes ----
let Q = null, lookTimer = 0;
const INV = ['Root position', 'First inversion', 'Second inversion'], INVP = [[0, 2, 4], [0, 2, 5], [0, 3, 5]];
function newShape() {
  stopRun(); hush(); clearTimeout(lookTimer);
  const want = nextSpec('shapes') || {}, sizes = want.sizes || [2, 3, 4, 5, 6, 7, 8]; let tries = 0;
  const kind = opt('sh', 'kind'), clef = opt('sh', 'clef') === 'both' ? pick(['treble', 'bass']) : opt('sh', 'clef'), lo = clef === 'treble' ? 29 : 17;
  const base = lo + Math.floor(Math.random() * 6), old = Q && Q.sig; let q;
  do {
    q = { kind, clef, key: 'C' };
    if (kind === 'int') {
      const n = pick(sizes), up = Math.random() < .7, two = Math.random() < .35, p = [base, base + n - 1];
      q.notes = two ? [{ d: 8, p }] : (up ? p : p.slice().reverse()).map(x => ({ d: 4, p: [x] }));
      q.ans = ordinal(n); q.list = sizes.map(ordinal); q.ask = 'How big is the jump?';
      q.why = n === 8 ? 'An octave goes from a line to a space, eight letter names apart.' : n % 2 ? `A ${q.ans} goes line to line or space to space.` : `A ${q.ans} goes from a line to a space, or a space to a line.`;
    } else if (kind === 'inv') {
      const i = Math.floor(Math.random() * 3); q.notes = [{ d: 8, p: INVP[i].map(x => base + x) }]; q.ans = INV[i]; q.list = INV; q.ask = 'Which chord shape?';
      q.why = ['Evenly stacked: all lines or all spaces.', 'The wider gap is at the top.', 'The wider gap is at the bottom.'][i];
    } else if (kind === 'line') {
      const w = pick(['Scale', 'Arpeggio', 'Broken chord']), pat = { Scale: [0, 1, 2, 3, 4, 5, 6, 7], Arpeggio: [0, 2, 4, 7, 7, 4, 2, 0], 'Broken chord': pick([[0, 2, 4, 2, 0, 2, 4, 2], [0, 4, 2, 4, 0, 4, 2, 4]]) }[w];
      q.notes = (w === 'Scale' && Math.random() < .5 ? pat.slice().reverse() : pat).map(x => ({ d: 2, p: [base + x] })); q.ans = w; q.list = ['Scale', 'Arpeggio', 'Broken chord']; q.ask = 'What is this pattern?';
      q.why = { Scale: 'Every move is a step, so the notes make a smooth slope.', Arpeggio: 'Chord notes in order, reaching all the way to the octave.', 'Broken chord': 'The same three chord notes rock to and fro: one hand position covers them all.' }[w];
    } else {
      q.key = pick(['C', 'G', 'F', 'D']); const r = pick([0, 3, 4]), inv = Math.floor(Math.random() * 3), deg = mod7(KEYS[q.key][0] + r), all = [0, 3, 4].map(z => noteName(mod7(KEYS[q.key][0] + z), q.key) + ' major');
      let p = Math.floor(lo / 7) * 7 + deg; while (p < lo - 1) p += 7;
      const ps = [p, p + 2, p + 4]; for (let i = 0; i < inv; i++) ps.push(ps.shift() + 7);
      q.notes = Math.random() < .5 ? [{ d: 8, p: ps }] : ps.map(x => ({ d: 4, p: [x] })); q.ans = noteName(p, q.key) + ' major'; q.list = all; q.ask = `In ${keyName(q.key)}: which chord?`;
      q.why = `${[p, p + 2, p + 4].map(x => noteName(x, q.key)).join(', ')}, ${INV[inv].toLowerCase()}.`;
    }
    q.sig = JSON.stringify([q.ans, q.notes, q.clef]);
  } while (q.sig === old || (want.ans && q.ans !== want.ans && ++tries < 200));
  Q = q; drawShape();
  $('shAsk').textContent = q.ask; $('shOut').textContent = ''; $('shNext').hidden = true;
  const s = +opt('sh', 'look'); $('shStave').classList.remove('gone');
  if (s) lookTimer = setTimeout(() => { if (!Q.done) $('shStave').classList.add('gone'); }, s * 1000);
}
const shapeWidth = () => Math.min($('shCard').clientWidth - 24, Q.notes.length > 4 ? 480 : 300);
function drawShape() {
  const d = drawMusic($('shStave'), { staves: [{ clef: Q.clef, bars: [Q.notes] }], key: Q.key, perLine: 1, width: shapeWidth() });
  if (Q.done || Q.clue) Feedback.markShape($('shStave'), Q, d, !Q.done);
  if (Q.said && Q.said !== Q.ans) Feedback.compare($('shCompare'), Q, Q.said, shapeWidth()); else $('shCompare').hidden = true;
  $('shAns').innerHTML = Q.list.map(a => `<button data-a="${a}">${a}</button>`).join('');
  if (Q.done) markShape();
  $('shClue').hidden = !!(Q.done || Q.clue);
}
const hearShape = () => { stopRun(); audio(); hush(); const t = AC.currentTime + .08, g = Q.notes.length > 4 ? .24 : .6; Q.notes.forEach((x, i) => x.p.forEach(p => piano(midi(p, Q.key), t + i * g, g, .22 / Math.sqrt(x.p.length)))); };
function markShape() { [...$('shAns').children].forEach(b => { b.disabled = true; b.classList.toggle('right', b.dataset.a === Q.ans); b.classList.toggle('wrong', b.dataset.a !== Q.ans); b.style.opacity = b.dataset.a === Q.ans ? 1 : ''; }); }
$('shAns').onclick = e => {
  const b = e.target.closest('button'); if (!b || Q.done) return;
  const ok = b.dataset.a === Q.ans;
  Q.done = true; Q.said = b.dataset.a; done('shapes'); report('shapes', { r: ok ? (Q.asked ? 1 : 2) : 0, tag: Q.kind + ':' + Q.ans, clef: Q.clef, said: Q.said }); clearTimeout(lookTimer); $('shStave').classList.remove('gone'); drawShape();
  $('shOut').innerHTML = `<p class="msg">${ok ? 'Yes: ' : 'This one is: '}${Q.ans.toLowerCase().replace(/^([a-g])([♯♭]? major)/, (m, a, c) => a.toUpperCase() + c)}</p><p class="soft">${Q.why}</p>`;
  $('shNext').hidden = false; focusNext('shapes', $('shNext')); hearShape();
};
// A clue marks the pattern without naming it, and brings the notes back if they have gone
const RULE = {
  int: 'Call the first note 1, then count every line and space until you reach the other note.',
  inv: 'Find the wider gap. No wider gap is root position, at the top is first inversion, at the bottom is second inversion.',
  line: 'A scale moves by step. An arpeggio skips through the chord as far as the octave. A broken chord rocks to and fro between three notes.',
  name: 'Look for the two notes with a 4th between them: the upper one names the chord. If there is no 4th, the lowest note names it.'
};
$('shClue').onclick = () => {
  $('shOut').innerHTML = `<p class="soft">${RULE[Q.kind]}</p>`;
  Q.clue = Q.asked = true; clearTimeout(lookTimer); $('shStave').classList.remove('gone'); drawShape(); };
$('shNext').onclick = newShape;
$('shHear').onclick = hearShape;

// ---- jumps by ear ----
// Every jump is between the key note and a note of its major scale, so each size always has the same sound.
let E = null;
const SEMIS = { 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12 };
const SIZES = { 1: [2, 3, 5, 8], 2: [2, 3, 4, 5, 6, 8], 3: [2, 3, 4, 5, 6, 7, 8] };
// Lowest and highest notes to sing, as MIDI numbers (62 is the D above middle C). The middle one suits most young voices.
const VOICES = { mid: [62, 75], low: [60, 72], high: [65, 77] };
const keynotes = (n, [low, high]) => Object.keys(KEYS).filter(k => !isMinor(k)).flatMap(k => [28, 35].map(o => [k, o + KEYS[k][0]])).filter(([k, p]) => midi(p, k) >= low && midi(p, k) + SEMIS[n] <= high);
const TUNES = {
  up: { 2: '“Frère Jacques” starts with this step.', 3: '“When the Saints Go Marching In” starts with this jump.', 4: '“Amazing Grace” starts with this jump.', 5: 'It is the jump in “Twinkle, Twinkle, Little Star”.', 6: '“My Bonnie Lies over the Ocean” starts with this jump.', 7: 'It stops one step short of the octave, so it sounds as if it wants to climb.', 8: '“Somewhere over the Rainbow” starts with this jump.' },
  down: { 2: '“Mary Had a Little Lamb” starts with this step.', 3: '“Swing Low, Sweet Chariot” starts with this jump.', 4: '“I’ve Been Working on the Railroad” starts with this jump.', 5: 'It lands firmly, like the last two notes of a march.', 6: 'It is a wide drop with a gentle, settled sound.', 7: 'It is a wide drop with a clash in it, one step short of the octave.', 8: 'It is the same note again, lower down.' }
};
const jumpName = (n, up) => (n === 8 ? 'an octave ' : `a ${ordinal(n)} `) + (up ? 'up' : 'down');
function newEar() {
  stopRun(); hush();
  const want = nextSpec('ear') || {};
  const kind = opt('ear', 'kind'), sizes = SIZES[opt('ear', 'size')], dir = opt('ear', 'dir'), old = E && E.sig; let e;
  do {
    const n = sizes.includes(want.jump) ? want.jump : pick(sizes), up = dir === 'mix' ? Math.random() < .5 : dir === 'up', [key, low] = pick(keynotes(n, VOICES[opt('ear', 'voice')])), high = low + n - 1;
    e = { kind, sizes, n, up, key, p: up ? [low, high] : [high, low], sig: [n, up].join() };
  } while (e.sig === old && !want.jump);
  E = Object.assign(e, { heard: false, named: kind === 'sing', checked: false, rated: false });
  $('earOut').textContent = ''; drawEar(); paintOnward('ear');
}
// size: which jump to play from the same first note, or 0 for the first note alone
function playJump(size) {
  stopRun(); audio(); hush();
  const m = midi(E.p[0], E.key), t = AC.currentTime + .08;
  piano(m, t, .75);
  if (size) piano(m + (E.up ? 1 : -1) * SEMIS[size], t + .8, 1.1);
}
function drawEar() {
  const sing = E.kind === 'sing', singing = E.named && E.kind !== 'name', name = jumpName(E.n, E.up);
  $('earAsk').textContent = sing ? `Sing ${name}` : 'How big is the jump?';
  $('earLead').textContent = sing ? 'Play the first note and sing it. Hear the next one in your head, sing it, then check.' : 'Listen as many times as you like, and hum it if that helps.';
  $('earHear').hidden = sing; $('earHear').classList.toggle('big', !E.named);
  $('earAns').hidden = sing;
  $('earAns').innerHTML = sing ? '' : E.sizes.map(n => `<button data-n="${n}"${E.heard ? '' : ' disabled'} class="${E.named && n === E.n ? 'right' : ''}">${ordinal(n)}</button>`).join('');
  $('earCard').hidden = !E.named;
  (sing ? $('earOut') : $('earNext').parentNode).after($('earCard'));   // singing from the notes needs them first
  if (E.named) drawMusic($('earStave'), { staves: [{ clef: 'treble', bars: [E.p.map(p => ({ d: 8, p: [p] }))] }], key: E.key, perLine: 1, width: Math.min($('earCard').clientWidth - 24, 300) });
  $('earSteps').hidden = !(sing ? E.checked : E.named);
  if (!$('earSteps').hidden) $('earStairs').innerHTML = Feedback.stairs(E);
  $('earSing').hidden = !singing; $('earSingLead').hidden = sing;
  $('earFirst').classList.toggle('big', singing && !E.checked);
  $('earRate').hidden = !E.checked || E.rated;
  $('earNext').hidden = !E.named; $('earNext').textContent = sing && !E.checked ? 'Skip this one' : 'Next';
  $('earNext').classList.toggle('big', E.kind === 'name' || E.checked);
}
$('earHear').onclick = () => { playJump(E.n); if (!E.heard) { E.heard = true; drawEar(); } };
$('earAns').onclick = e => {
  const b = e.target.closest('[data-n]'); if (!b) return;
  const n = +b.dataset.n; playJump(n);
  if (E.named) return;   // afterwards the buttons are for comparing
  E.named = true; E.said = n; done('ear'); report('ear', { r: n === E.n ? 2 : 0, tag: (E.up ? 'up:' : 'down:') + E.n, said: n }); drawEar();
  $('earOut').innerHTML = `<p class="msg">${n === E.n ? 'Yes' : 'This one is'}${n === E.n ? ', ' : ' '}${jumpName(E.n, E.up)}.</p><p class="soft">${TUNES[E.up ? 'up' : 'down'][E.n]} ${n === E.n ? 'Tap any size to compare it from the same note.' : `You just heard ${jumpName(n, E.up)}. Tap the sizes to compare them from the same note.`}</p>`;
};
$('earWalk').onclick = () => Feedback.walk(E, $('earStairs'));
$('earFirst').onclick = () => playJump(0);
$('earCheck').onclick = () => {
  playJump(E.n); if (E.checked) return;
  E.checked = true; if (E.kind === 'sing') { done('ear'); $('earOut').innerHTML = `<p class="soft">${TUNES[E.up ? 'up' : 'down'][E.n]}</p>`; }
  drawEar();
};
$('earRate').onclick = e => {
  const b = e.target.closest('[data-r]'); if (!b) return;
  E.rated = true; drawEar(); paintOnward('ear');
  if (E.kind === 'sing') report('ear', { r: +b.dataset.r, tag: (E.up ? 'up:' : 'down:') + E.n, self: true });
  $('earOut').innerHTML = `<p class="msg">${['Worth another listen.', 'Close is good.', 'You heard it before you sang it.'][b.dataset.r]}</p><p class="soft">${['Try sliding your voice up or down until it meets the second note.', 'Play the first note and try once more, or move on.', 'That is the same skill as playing a tune you have in your head.'][b.dataset.r]}</p>`;
  focusNext('ear', $('earNext'));
};
$('earNext').onclick = () => { newEar(); if (E.kind !== 'sing') $('earHear').click(); };

// ---- play a phrase ----
// The goes that make up one phrase, in order. After these, more goes alone are optional.
const GOES = { aw: ['alone', 'with'], wa: ['with', 'alone'], a: ['alone'] };
const GOTEXT = { alone: ['On your own', 'Just the pulse, no tune.'], with: ['With the app', 'The app plays too. Stay with it, and don’t go back to fix anything.'] };
let P = null;
function newPlay() {
  stopRun(); hush();
  const want = nextSpec('play') || {}, k = opt('pl', 'key');
  P = { ph: makePhrase({ ...want, metre: metreOf('pl'), level: opt('pl', 'level'), key: k === 'mix' ? pick(Object.keys(KEYS)) : k, hands: opt('pl', 'hands') }), shapes: false, go: 0, goes: GOES[opt('pl', 'goes')] };
  $('plOut').textContent = ''; drawPlay();
  const sig = keySig(P.ph.key).join(', ') || 'no sharps or flats';
  $('plLook').textContent = `Look first: ${keyName(P.ph.key)} (${sig}), ${P.ph.metre}. Find your starting notes, then look for steps, jumps and chord shapes.` + (P.ph.upbeat ? ` It starts with an upbeat: count one more whole bar, and come in on its last ${P.ph.metre === '6/8' ? 'quaver' : 'beat'}.` : '');
}
function drawPlay() {
  P.drawn = drawMusic($('plStave'), { ...P.ph, labels: P.shapes ? P.ph.labels : null }); P.groups = P.drawn.groups;
  beatsRow('plBeats', P.ph.metre); $('plShapes').textContent = P.shapes ? 'Hide the shapes' : 'Show the shapes';
  paintGoes();
}
const goKind = () => P.goes[P.go] || 'alone';
function paintGoes() {
  const over = P.go >= P.goes.length, steps = [...P.goes.map(k => GOTEXT[k][0]), 'Again, if you like'];
  $('plGoes').innerHTML = steps.map((t, i) => `<li class="${i < P.go ? 'f' : ''}"${i === Math.min(P.go, P.goes.length) ? ' aria-current="step"' : ''}>${t}</li>`).join('');
  $('plHow').textContent = GOTEXT[goKind()][1];
  $('plGo').textContent = run ? 'Stop' : over ? 'Once more alone' : 'Count me in';
  $('plGo').classList.toggle('big', !over || !!run); $('plNew').classList.toggle('big', over && !run);
  paintCount();
  $('plHear').hidden = !P.go;   // reading comes first: no hearing the tune before the first go
}
// Says whether this phrase has counted yet, and how many of today's are done
function paintCount() {
  const row = PLAN.find(x => x[0] === 'play'), n = (S.days[dayKey()] || {}).play || 0, el = $('plCount');
  el.hidden = !row; if (!row) return;
  const share = row[3], all = n >= share;
  el.classList.toggle('f', !!P.go);
  el.textContent = P.go ? `This phrase has counted. ${all ? (n > share ? `That’s ${n} today, more than your ${share}.` : `That’s all ${share} for today.`) : `${n} of ${share} done today.`}`
    : all ? `Today’s ${share} phrases are done. This one is extra.` : `Phrase ${n + 1} of ${share} today. It counts once you reach the end.`;
}
$('plGo').onclick = () => {
  if (run) return stopRun();
  const van = opt('pl', 'van') === 'on', kind = goKind(), bpm = +opt('pl', 'bpm');
  const reset = () => { $('plShapes').disabled = false; P.groups.forEach(g => g.classList.remove('vanish')); paintGoes(); };
  $('plOut').textContent = ''; $('plShapes').disabled = true;
  const phrase = P, notes = [];
  const r = startRun({ metre: P.ph.metre, bars: P.ph.staves[0].bars.length, bpm, pulse: 'all', beatsId: 'plBeats', onstop: () => { PN.take = null; reset(); },
    onbar: b => { keepInView($('plStave'), P.drawn, b); if (van) P.groups.slice(0, b || !P.ph.upbeat ? b + 1 : 0).forEach(g => g.classList.add('vanish')); },
    onend: () => {
      reset(); $('plGo').disabled = true;
      hearOut(phrase, notes, r, found => {
        PN.take = null; $('plGo').disabled = false;
        if (found && kind === 'alone' && !phrase.result) { phrase.measured = true; phrase.result = { r: found.mark, bars: found.bars.flatMap((b, i) => b.lost || !b.notes ? [i] : []) }; }
        phrase.last = kind; phrase.go++;
        // One complete go counts as a phrase. Later goes are worth having, but are not needed for the day's share.
        if (phrase.go === 1) phrase.nth = done('play');
        if (phrase.go === phrase.goes.length) secondGo(phrase.nth);
        if (phrase.result && !phrase.sent) { phrase.sent = true; outcome('play', phrase.result); }
        if (P !== phrase) return;
        paintGoes();
        if (found) showTake(found); else askTake(kind, notes.length);
        if (r.byClock) $('plOut').insertAdjacentHTML('beforeend', '<p class="soft">The sound stopped part way, so this was timed without it.</p>');
        $('plOut').scrollIntoView({ block: 'nearest' });
      });
    } });
  if (pianos().length) PN.take = (m, ms) => { const t = runTime(ms, r); if (t > -r.beat * .5) notes.push({ m, t, came: performance.now() }); };
  // Left in place after the run, because the last note is often still down when it ends
  PN.lift = (m, ms) => { const n = notes.findLast(x => x.m === m); if (n && !n.end) n.end = Math.max(n.t + .03, runTime(ms, r)); };
  if (kind === 'with') playStaves(P.ph, r.start, r.tick);
  paintGoes();
};
// Someone running behind the pulse is still playing when it ends, so listen until they finish or go quiet
function hearOut(phrase, notes, r, then) {
  const end = performance.now(), since = ms => (performance.now() - ms) / 1000;
  (function look() {
    let found = null;
    try { if (notes.length) found = followPhrase(phrase.ph, notes, r.beat); } catch (e) { console.error(e); }
    const quiet = notes.length ? since(notes[notes.length - 1].came) : Infinity;
    if (P !== phrase || $('play').hidden || quiet > r.beat * (found && found.finished ? 1 : 2.5) || since(end) > r.barT * 2) then(found);
    else { if (since(end) > .5 && P === phrase) $('plOut').innerHTML = '<p class="soft">Still listening. Carry on to the end.</p>'; setTimeout(look, 150); }
  })();
}
// No piano, or playing that could not be followed: the player judges instead
function askTake(kind, some) {
  $('plOut').innerHTML = (some ? '<p class="soft">I couldn’t match that to the page this time, so you be the judge.</p>' : '') + `<p class="msg">How did it go?</p><div class="answers" id="plRate">${(kind === 'with' ? ['Stayed together to the end', 'Drifted, but joined back in', 'Stopped'] : ['Kept going to the end', 'Wobbled, but carried on', 'Stopped']).map((t, i) => `<button data-r="${2 - i}">${t}</button>`).join('')}</div>`;
}
const nextGo = () => P.go >= P.goes.length ? 'Try a new one, or play this once more alone.' : `Play it again ${goKind() === 'with' ? 'with the app' : 'on your own'}${paying('play', P.nth) ? ' for 1 more star' : ''}, or choose a new phrase.`;
const barOne = () => P.ph.upbeat ? 0 : 1;   // bars are counted from the first full one
// Beat first, then pauses. Notes come last, and only when asked for.
function showTake(f) {
  const n = f.bars.length, last = f.bars[n - 1].beat, back = f.pauses.length && last === 'even';
  const place = p => p.first ? (p.bar ? `before bar ${p.bar + barOne()}` : 'before you began') : `in bar ${p.bar + barOne()}, before beat ${p.beat}`;
  const even = f.bars.filter(b => b.beat === 'even').length, tail = f.bars.filter(b => b.off !== null).pop();
  const msg = !f.finished ? `You got as far as bar ${f.bars.reduce((a, b, i) => b.beat === 'missing' ? a : i, 0) + barOne()}.`
    : f.steady ? 'You kept with the pulse from start to finish.'
    : back ? 'You lost the pulse for a moment, then found it again.'
    : f.pauses.length ? 'You kept going to the end, a little behind the pulse.'
    : tail.off < -.35 ? 'You kept going, but ran ahead of the pulse.' : tail.off > .35 ? 'You kept going, but slipped behind the pulse.' : 'You kept going and ended with the pulse.';
  const say = f.pauses.slice(0, 2).map(place).join(' and ');
  const pause = !f.finished ? 'If you get lost, wait for a beat one and jump back in there. ' : say ? `There was a pause ${say}${f.pauses.length > 2 ? ', and a few more' : ''}. ${f.pauses[0].first && f.pauses[0].bar ? 'Look ahead to the next bar while you hold the last note.' : 'Let that note go and join in on the next beat.'} ` : tail.off < -.35 ? 'Listen for the click on each beat one. ' : '';
  const WORD = { even: 'with the pulse', pause: 'pause', late: 'behind', early: 'ahead', missing: 'not heard' };
  $('plOut').innerHTML = `<p class="msg">${msg}</p><ol class="took">${f.bars.map((b, i) => `<li class="${b.beat === 'even' ? '' : b.beat === 'missing' ? 'none' : 'off'}"><b>${i + barOne() ? 'Bar ' + (i + barOne()) : 'Upbeat'}</b>${WORD[b.beat]}</li>`).join('')}</ol><p class="soft">${pause}${nextGo()}</p><div class="row"><button id="plNotes">See what you played</button></div>`;
  const ph = P.ph;
  $('plNotes').onclick = () => {
    $('plNotes').parentNode.outerHTML = `<div id="plRoll"></div>${notesTold(f)}`;
    PianoRoll.show($('plRoll'), ph, f, differed(f), i => i + barOne() ? 'Bar ' + (i + barOne()) : 'Upbeat');
    $('plRoll').scrollIntoView({ block: 'nearest' });
  };
}
// Bars that were never reached are not wrong notes
const differed = f => f.wrong.filter(w => f.bars[w.bar].beat !== 'missing');
function notesTold(f) {
  const plain = ks => ks.map(k => KEYNAMES[k % 12]).join(', '), MAX = 4;
  const one = w => `<li>${w.bar + barOne() ? 'Bar ' + (w.bar + barOne()) : 'Upbeat'}: ${w.missed ? `${plain(w.want)} was not heard.` : w.octave ? `${plain(w.want)} was right, in a different octave.` : `${plain(w.want)} is written, and ${plain(w.got)} was played.`}</li>`;
  const whole = f.octave ? `<p class="soft">You played it an octave ${f.octave > 0 ? 'higher' : 'lower'} than written.</p>` : '';
  const wrong = differed(f);
  if (!wrong.length) return whole + `<p class="soft">${f.finished && f.bars.every(b => b.beat !== 'missing') ? 'Every written note was there.' : 'The notes you played were right.'}</p>`;
  return `${whole}<p class="soft">The written notes that differed are red.</p><ul class="soft">${wrong.slice(0, MAX).map(one).join('')}${wrong.length > MAX ? `<li>And ${wrong.length - MAX} more.</li>` : ''}</ul>`;
}
function paintPlayPiano() {
  const on = pianos().length;
  $('plPiano').hidden = !on && !navigator.requestMIDIAccess;
  $('plPiano').firstChild.textContent = on ? 'Listening to your piano.' : 'Got a digital piano and a cable?';
  $('plPiano').lastElementChild.hidden = !!on;
}
$('plOut').onclick = e => {
  const b = e.target.closest('[data-r]'); if (!b) return;
  if (P.last === 'alone' && !P.measured) outcome('play', { r: +b.dataset.r, self: true });   // only the first one counts
  const next = nextGo();
  $('plOut').innerHTML = `<p class="msg">${['That tells you something useful.', 'Carrying on is the hard part, and you did it.', 'That’s sight reading.'][b.dataset.r]}</p><p class="soft">${b.dataset.r === '0' ? 'A slower speed can help. ' : ''}${next}</p>`;
};
$('plShapes').onclick = () => { P.shapes = !P.shapes; drawPlay(); };
$('plHear').onclick = () => hearStaves(P.ph, +opt('pl', 'bpm'));
$('plNew').onclick = newPlay;

// ---- today and navigation ----
const BASEPLAN = [['tap', 'Tap the rhythm', 'Keep every bar the same length', 3], ['hunt', 'Find the barlines', 'See where each bar begins', 3], ['shapes', 'Spot the shape', 'Intervals, chords and arpeggios', 5], ['ear', 'Jumps by ear', 'Hear it, name it, sing it', 3], ['beat', 'Feel the beat', 'Tap along and hear how it’s grouped', 3], ['play', 'Play a phrase', 'Alone, then with the app', 2]];
const PLAN = [];      // today's version, filled in by setPlan()
setPlan();
const nextUp = () => { const d = S.days[dayKey()] || {}; return PLAN.find(([k, , , n]) => (d[k] || 0) < n); };
// How much of today's share is done, and the way on to the next activity once it is
function paintOnward(k) {
  const row = PLAN.find(x => x[0] === k), el = $('onward'); el.hidden = !row; if (!row) return;
  const n = (S.days[dayKey()] || {})[k] || 0, nx = nextUp();
  el.hidden = k === 'play' && n < row[3];   // Play says this for itself
  // In Jumps by ear, singing comes before moving on
  if (k === 'ear' && E && E.named && E.kind !== 'name' && !E.rated) el.hidden = true;
  const over = n >= row[3] && !el.hidden; $(k).classList.toggle('enough', over);
  $(OPTOF[k] + 'Opts').before(el);
  el.innerHTML = `<p>${n < row[3] ? `${n} of ${row[3]} today` : nx ? `✓ ${Math.min(n, row[3])} of ${row[3]} done` : '✓ All done for today'}</p>` + (n < row[3] ? '' : `<button class="go" data-go="${nx ? nx[0] : 'today'}">${nx ? 'On to: ' + nx[1].toLowerCase() : 'Finish'}</button>`);
}
// Where the keyboard goes after an answer: on to the next activity if this one's share has just been done
const focusNext = (k, b) => { const on = $(k).classList.contains('enough') && (S.days[dayKey()] || {})[k] === (PLAN.find(x => x[0] === k) || [])[3]; (on ? $('onward').querySelector('button') : b).focus({ preventScroll: true }); };
// Marks each activity at the top of the page: a ring for still to do today, a tick for done
function paintNav() {
  const d = S.days[dayKey()] || {};
  document.querySelectorAll('#nav button').forEach(b => {
    const row = PLAN.find(x => x[0] === b.dataset.go), did = row && (d[row[0]] || 0) >= row[3];
    b.classList.toggle('did', !!did); b.classList.toggle('todo', !!row && !did);
    b.title = !row ? 'Not in today’s plan' : did ? 'Done today' : 'Still to do today';
  });
}
function showToday() {
  setPlan();
  paintPetCard(); paintNav(); paintShared();
  const d = S.days[dayKey()] || {};
  $('plan').innerHTML = PLAN.map(([k, t, s, n]) => `<button data-go="${k}"><span><b>${t}</b><small>${s}</small></span><span class="dots" role="img" aria-label="${Math.min(d[k] || 0, n)} of ${n} done">${Array.from({ length: n }, (_, i) => `<i class="${i < (d[k] || 0) ? 'f' : ''}"></i>`).join('')}</span></button>`).join('');
  const nx = nextUp();
  const left = PLAN.filter(([k, , , n]) => (d[k] || 0) < n), started = PLAN.some(([k]) => d[k]), last = left.length === 1 && left[0][0] === 'play';
  $('dayTitle').textContent = !nx ? 'All done for today' : !started ? 'Five minutes, any order' : last ? 'Just the piano part left' : `${left.length} ${left.length === 1 ? 'activity' : 'activities'} left today`;
  $('dayNote').hidden = !!nx && !last;
  $('dayNote').textContent = last ? `It can wait until you’re at a piano, later today.${S.sync ? ' Use this device or any linked one.' : ''}` : 'Nothing else to do. Anything more is a bonus.';
  $('next').dataset.go = nx ? nx[0] : PLAN[0][0]; $('next').textContent = nx ? (started ? 'Next: ' : 'Start: ') + nx[1].toLowerCase() : 'One more for fun';
  $('next').classList.toggle('big', !!nx);
  $('noPiano').innerHTML = noPiano() ? 'At a piano after all?<small>Put the phrases back in today’s plan</small>' : 'No piano at all today?<small>Swap the phrases for two tunes to tap</small>';
  $('noPiano').hidden = !noPiano() && (d.play || 0) > 0;
  const c = practised(7), fresh = news();
  $('days').textContent = c ? `Practised on ${c} of the last 7 days.` : '';
  $('news').hidden = !fresh.length; $('news').textContent = 'New today. ' + fresh.join('. ') + '.';
}
const VIEWS = { today: [showToday], tap: [() => T ? drawTap() : newTap(), newTap, 'tap'], hunt: [() => H ? drawHunt() : newHunt(), newHunt, 'hunt'], shapes: [() => Q ? drawShape() : newShape(), newShape, 'sh'], ear: [() => E ? drawEar() : newEar(), newEar, 'ear'], play: [() => P ? drawPlay() : newPlay(), newPlay, 'pl'] };
VIEWS.beat = [drawBeat, newBeat, 'bt'];
let view = '';
VIEWS.cage = [showCage];
$('noPiano').onclick = () => { S.nopiano = noPiano() ? '' : dayKey(); save(); T = null; showToday(); };
VIEWS.progress = [showProgress];
// Coming back to an exercise that was finished starts a new one. A phrase stays, because it can be played again.
function freshen(v) {
  const s = SPEC[v]; if (!s || !s.fin || v === 'play') return;
  if (v === 'tap') T = null; if (v === 'hunt') H = null; if (v === 'shapes') Q = null; if (v === 'ear') E = null; if (v === 'beat') forgetBeat();
}
// The app is often left open overnight. On a new day, start from the new day's plan.
let today = dayKey();
function newDay() {
  if (document.hidden || run || today === dayKey()) return;
  today = dayKey(); T = H = Q = E = P = null; forgetBeat(); setPlan(); go('today');
}
document.addEventListener('visibilitychange', newDay); addEventListener('focus', newDay); setInterval(newDay, 60000);
function go(v) {
  if (!VIEWS[v]) v = 'today';
  stopRun(); hush(); leaveCage(); view = v;
  Object.keys(VIEWS).forEach(k => { $(k).hidden = k !== v; });
  document.querySelectorAll('header [data-go]:not(.logo)').forEach(b => b.dataset.go === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  freshen(v);
  if (VIEWS[v][2]) OPTSHOW[VIEWS[v][2]]();
  VIEWS[v][0](); paintOnward(v); paintNav();
  try { history.replaceState(null, '', '#' + v); } catch (e) {}
  scrollTo(0, 0);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
VIEWS.piano = [showPiano];
VIEWS.sync = [showSync];
const openPlay = VIEWS.play[0];
VIEWS.play[0] = () => { openPlay(); paintPlayPiano(); rejoinPiano(); };
const CHANGED = {
  tap: k => { stopRun(); if (k !== 'bpm' && k !== 'pulse') newTap(); }, hunt: newHunt, sh: newShape, ear: newEar, bt: newBeat,
  pl: k => { stopRun(); if (k !== 'bpm' && k !== 'van') newPlay(); }
};
const OPTSHOW = Object.fromEntries(Object.keys(OPTS).map(m => [m, () => showOpts(m, CHANGED[m])]));
paintStars();
go(location.hash.slice(1));
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; if (!run) VIEWS[view][0](); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !run) return;
  noteRun(run, 'because the page was hidden'); stopRun();
  const out = $({ tap: 'tapOut', play: 'plOut' }[view]);
  if (out) out.innerHTML = '<p class="msg">That stopped because the screen went off or you left the page.</p><p class="soft">Start again when you’re ready.</p>';
});
if ('serviceWorker' in navigator && /github\.io$/.test(location.hostname)) {
  // A new version that arrives before anything has been touched is shown at once. Otherwise it waits for the next opening.
  let touched = false; ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { touched = true; }, { once: true, capture: true }));
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'updated' && had && !touched) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
