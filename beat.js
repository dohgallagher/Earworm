// Feel the beat: hear a short tune, tap along with its beat, then say how the beats are grouped. Nothing is counted in and nothing is
// written down until afterwards, so the beat has to be heard. Uses startRun, done, report and nextSpec from app.js and progress.js.
const { newBeat, drawBeat, judgeBeat, forgetBeat } = (() => {
const $ = id => document.getElementById(id);   // this file runs before app.js
let B = null;
const BARS = 8;
const TIMES = { '2/4': 'Two time', '3/4': 'Three time', '4/4': 'Four time', '6/8': '6/8 time' };
const FROM = { 1: ['2/4', '3/4'], 2: ['2/4', '3/4', '4/4'], 3: ['2/4', '3/4', '4/4', '6/8'] };
const PACE = { '2/4': [80, 100], '3/4': [92, 120], '4/4': [96, 120], '6/8': [52, 66] };   // beats a minute
const WHY = {
  '2/4': 'The low note comes back every second beat: ONE two, ONE two.',
  '3/4': 'The low note comes back every third beat: ONE two three, ONE two three.',
  '4/4': 'The low note comes back every fourth beat: ONE two three four.',
  '6/8': 'There are two beats in a bar, and each splits into three quavers: ONE two three FOUR five six.'
};
const LEAD = {
  all: 'Listen first. When you feel the beat, tap along with it, and keep going to the end.',
  one: 'This time tap only the strong beats: the first beat of every bar.',
  drop: 'Tap along with the beat. Halfway through, the accompaniment stops. Keep the beat going.'
};

function newBeat() {
  stopRun(); hush();
  const want = nextSpec('beat') || {}, from = FROM[opt('bt', 'level')], metre = from.includes(want.metre) ? want.metre : pick(from), [lo, hi] = PACE[metre];
  const ph = makePhrase({ metre, level: metre === '6/8' ? '1' : pick(['1', '1', '2']), key: pick(['C', 'G', 'F', 'D', 'Bb', 'Am', 'Dm', 'Em']), hands: 'both', lh: 'three', bars: BARS, five: false });
  B = { metre, from, todo: opt('bt', 'do'), ph, bpm: lo + Math.round(Math.random() * (hi - lo)), heard: false, asked: false, said: '', take: null };
  $('btOut').textContent = ''; drawBeat();
}
// The tune over a low note on each strong beat and light chords in between. drop: the accompaniment stops halfway
function playTune(t0, tick, drop) {
  const m = METRES[B.metre], key = B.ph.key, [tune, left] = B.ph.staves;
  let t = t0;
  tune.bars.forEach(bar => { let at = 0; bar.forEach(x => { if (!x.rest) noteMidis(x, key).forEach(p => piano(p, t + at * tick, x.d * tick * .9, at ? .16 : .24)); at += x.d; }); t += m.bar * tick; });
  const step = m.beat === 6 ? 2 : 4;
  left.bars.slice(0, drop ? BARS / 2 : BARS).forEach((bar, b) => {
    const chord = noteMidis(bar[0], key), start = t0 + b * m.bar * tick, last = b === BARS - 1;
    for (let at = 0; at < m.bar; at += step) {
      const when = start + at * tick;
      if (!at) { piano(chord[0], when, step * tick, .26); piano(chord[0] + 12, when, step * tick, .1); }
      else if (!last) chord.forEach(p => piano(p + 12, when, step * tick * .5, at % m.beat ? .035 : .06));
    }
  });
}
// pulse: clicks to hear with it, all | one | none
function play(pulse, { drop, beats, then } = {}) {
  const r = startRun({ metre: B.metre, bars: BARS, bpm: B.bpm, pulse, lead: false, beatsId: beats, onstop: paint, onend: me => { then && then(me); paint(); } });
  playTune(r.start, r.tick, drop); paint();
}

// ---- judging the taps ----
// How steady the taps were against the tune, whatever beat they settled on. A steady delay from the speaker or the finger never counts.
// every: beats between taps (1 is the beat itself, n is once a bar). on: which beat of the bar they landed on, counted from 0
function judgeBeat(taps, beat, n, want) {
  if (taps.length < (want === 1 ? 4 : 3)) return null;
  const x = taps.map(t => t / beat), gaps = x.slice(1).map((v, i) => v - x[i]).sort((a, b) => a - b), mid = gaps[gaps.length >> 1];
  const every = [want, 1, .5, 1 / 3, 2, n].reduce((a, u) => Math.abs(Math.log(mid / u)) < Math.abs(Math.log(mid / a)) - .01 ? u : a);
  // The average place of the taps within one gap, worked out around a circle
  const turn = v => v / every * 2 * Math.PI, off = Math.atan2(x.reduce((s, v) => s + Math.sin(turn(v)), 0), x.reduce((s, v) => s + Math.cos(turn(v)), 0)) / 2 / Math.PI * every;
  const near = x.filter(v => { const d = (v - off) / every; return Math.abs(d - Math.round(d)) * every < .22 * Math.min(1, every); });
  const end = (BARS - 1) * n, from = Math.min(x[0], n * 3);
  const due = Math.max(1, Math.floor((end - from) / every)), got = near.filter(v => v < end - .3).length;
  const late = near.filter(v => v >= BARS / 2 * n && v < end - .3).length, lateDue = Math.max(1, Math.floor((end - BARS / 2 * n) / every));
  const slip = off - Math.round(off), on = near.map(v => ((Math.round(v - slip) % n) + n) % n), count = on.reduce((c, k) => (c[k]++, c), Array(n).fill(0));
  return { every, steady: near.length / x.length >= .75 && got / due >= .7, held: late / lateDue >= .7, joined: Math.max(1, Math.floor((near.length ? near[0] : x[0]) / n + .1) + 1),
    on: count.indexOf(Math.max(...count)), hits: new Set(near.map(v => Math.round(v - slip))) };
}
function sayTaps(j, want, n) {
  if (!j) return ['There weren’t enough taps to follow.', 'Next time, start tapping as soon as you feel the beat.'];
  if (!j.steady) return ['Your taps drifted from the beat in places.', B.todo === 'drop' && !j.held ? 'It is harder once the accompaniment stops. Keep the beat going in your body: nod, or tap a foot.' : 'Listen for the low note at the start of each bar, and let it pull you back.'];
  if (want > 1) {
    if (j.every === n) return j.on ? [`You were steady, once a bar, on beat ${j.on + 1}.`, 'The strong beat is where the low note comes.'] : ['You found the strong beats and kept them even.', 'That is what makes every bar last the same time.'];
    return j.every === 1 ? ['You kept the beat, on every beat.', 'The strong beats are the ones with the low note.'] : ['You were steady, but not on the strong beats.', 'Listen for the low note, and tap only there.'];
  }
  if (j.every === 1) return [B.todo === 'drop' ? 'You kept the beat, even on your own.' : j.joined > 1 ? `You found the beat by bar ${j.joined} and kept it.` : 'You found the beat straight away and kept it.', ''];
  return j.every < 1 ? ['You were steady, tapping faster than the beat.', 'Try the slower pulse underneath, the one you would walk to.'] : [j.every === n ? 'You were steady, tapping once a bar.' : 'You were steady, tapping every other beat.', 'There are more beats in between.'];
}
const want = () => B.todo === 'one' ? METRES[B.metre].n : 1;
// One dot for each beat, filled where a tap landed
const picture = (j, n) => `<div class="beatMap" role="img" aria-label="Where your taps landed">${Array.from({ length: BARS }, (_, b) => `<span>${Array.from({ length: n }, (_, i) => `<i class="${i ? '' : 'one'}${j.hits.has(b * n + i) ? ' f' : ''}"></i>`).join('')}</span>`).join('')}</div><p class="soft">Each group is a bar, with a bigger dot for the strong beat. Filled dots are where you tapped.</p>`;

// ---- the page ----
function paint() {
  if (!B) return;
  const on = !!run, over = !!B.said;
  $('btGo').textContent = on ? 'Stop' : B.heard ? 'Hear it again' : 'Start the tune';
  $('btGo').hidden = over; $('btGo').classList.toggle('big', !B.heard || on);
  $('btClue').hidden = !B.heard || over || on;
  $('btAsk').hidden = !B.heard || over;
  $('btPad').hidden = B.heard;
  $('btAfter').hidden = !over; $('btWith').textContent = on ? 'Stop' : 'Hear it with the beat';
}
function drawBeat() {
  $('btLead').textContent = LEAD[B.todo];
  $('btAns').innerHTML = B.from.map(m => `<button data-m="${m}">${TIMES[m]}</button>`).join('');
  $('btCard').hidden = !B.said;
  if (B.said) { const s = B.ph.staves[0]; drawMusic($('btStave'), { staves: [{ clef: s.clef, bars: s.bars.slice(0, 4) }], metre: B.metre, key: B.ph.key }); beatsRow('btBeats', B.metre); }
  paint();
}
function first() {
  const b = B;
  play('none', { drop: B.todo === 'drop', then: me => {
    if (B !== b) return;
    B.heard = true; B.take = judgeBeat(me.taps, me.beat, METRES[B.metre].n, want());
    paint(); $('btAsk').scrollIntoView({ block: 'nearest' });
  } });
}
$('btGo').onclick = () => run ? stopRun() : B.heard ? play('none') : first();
$('btClue').onclick = () => { B.asked = true; $('btOut').innerHTML = '<p class="soft">Each click is a strong beat. Count the beats from one click to the next.</p>'; play('one'); };
$('btAns').onclick = e => {
  const b = e.target.closest('[data-m]'); if (!b || B.said) return;
  stopRun(); B.said = b.dataset.m;
  const n = METRES[B.metre].n, right = B.said === B.metre, j = B.take, w = want(), tapped = !!j && j.steady && j.every === w && (w === 1 || !j.on);
  done('beat'); report('beat', { r: right && tapped && !B.asked ? 2 : right || tapped ? 1 : 0, tag: B.metre });
  const [msg, tip] = sayTaps(j, w, n);
  $('btOut').innerHTML = `<p class="msg">${right ? 'Yes, ' : 'This one is in '}${TIMES[B.metre].toLowerCase()}.</p><p class="soft">${WHY[B.metre]}</p><p class="msg">${msg}</p>${tip ? `<p class="soft">${tip}</p>` : ''}${j ? picture(j, n) : ''}`;
  drawBeat(); focusNext('beat', $('btNext'));
};
$('btWith').onclick = () => { if (run) return stopRun(); $('btCard').scrollIntoView({ block: 'nearest' }); play('all', { beats: 'btBeats' }); };
$('btNext').onclick = () => { newBeat(); scrollTo(0, 0); first(); };
return { forgetBeat: () => { B = null; }, newBeat, drawBeat: () => B ? drawBeat() : newBeat(), judgeBeat };
})();
