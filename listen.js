// Works out what happened when a phrase was played on a connected piano. No page or sound here: notes in, findings out.
// Beat first, then pauses, then notes. A wrong note still counts as keeping going.

// Each written moment on one stave: when it falls (in beats), its bar, and the keys to press
function writtenMoments(ph, stave) {
  const m = METRES[ph.metre], out = [], pitches = x => typeof noteMidis === 'function' ? noteMidis(x, ph.key) : x.p.map(p => midi(p, ph.key));
  let at = ph.upbeat ? m.bar - ph.upbeat : 0;   // an upbeat is the end of a full first bar
  ph.staves[stave].bars.forEach((bar, b) => bar.forEach((x, i) => {
    if (!x.rest && !x.tie) out.push({ at: at / m.beat, bar: b, stave, i, keys: pitches(x) });
    at += x.d;
  }));
  return out;
}
// Notes struck together become one moment; on a stave with single notes each stands alone
function playedMoments(notes, chords, beat) {
  const out = [];
  notes.forEach(n => {
    const last = out[out.length - 1];
    if (chords && last && (n.t - last.at) * beat < .2) { last.keys.push(n.m); last.from.push(n); } else out.push({ at: n.t, keys: [n.m], from: [n] });
  });
  return out;
}
const keyGap = (a, b) => a === b ? 0 : (a - b) % 12 === 0 ? .6 : Math.abs(a - b) <= 2 ? .8 : 1.1;
// Cheapest way to line up what was written with what was played. Time only breaks ties, so a pause does not turn later notes wrong.
function lineUp(want, got) {
  const MISS = 1.15, EXTRA = .9, n = want.length, k = got.length;
  const pair = (w, g) => w.keys.reduce((s, x) => s + Math.min(...g.keys.map(y => keyGap(x, y))), 0) / w.keys.length + Math.min(Math.abs(g.at - w.at), 3) * .12;
  const c = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: k + 1 }, (_, j) => i && j ? 0 : i * MISS + j * EXTRA));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= k; j++) c[i][j] = Math.min(c[i - 1][j - 1] + pair(want[i - 1], got[j - 1]), c[i - 1][j] + MISS, c[i][j - 1] + EXTRA);
  const pairs = Array(n).fill(null); let i = n, j = k;
  while (i && j) {
    if (Math.abs(c[i][j] - c[i - 1][j - 1] - pair(want[i - 1], got[j - 1])) < 1e-9) { pairs[--i] = got[--j]; }
    else if (Math.abs(c[i][j] - c[i - 1][j] - MISS) < 1e-9) i--; else j--;
  }
  return { cost: c[n][k], pairs };
}
const middle = a => { const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

// played: [{ m: key number, t: seconds after bar 1 began, end: when the key came up, if it has }]. beat: seconds.
// Returns null if the playing can't be matched to the page with any confidence.
function followPhrase(ph, played, beat) {
  const notes = played.map(n => ({ m: n.m, t: n.t / beat, src: n })).sort((a, b) => a.t - b.t), staves = ph.staves.map((_, k) => writtenMoments(ph, k));
  if (!notes.length) return null;
  // Sharing notes between the hands goes by pitch and time. drift says how far behind the page each moment was, so that
  // after a pause the hands are still told apart.
  const deal = (shift, drift) => {
    const split = staves.map(() => []);
    notes.forEach(n => {
      const due = n.t - drift(n.t); let best = Infinity, hand = 0;
      staves.forEach((w, k) => w.forEach(x => x.keys.forEach(y => { const d = Math.abs(y + shift - n.m) + Math.min(Math.abs(x.at - due), 3) * .8; if (d < best) { best = d; hand = k; } })));
      split[hand].push(n);
    });
    let cost = 0;
    const all = staves.flatMap((w, k) => {
      const moved = w.map(x => ({ ...x, keys: x.keys.map(y => y + shift) })), r = lineUp(moved, playedMoments(split[k], w.some(x => x.keys.length > 1), beat));
      cost += r.cost; return moved.map((x, i) => ({ ...x, got: r.pairs[i] }));
    });
    return { shift, cost, all };
  };
  const attempt = shift => {
    let best = deal(shift, () => 0);
    for (let pass = 0; staves.length > 1 && pass < 3; pass++) {
      const sure = best.all.filter(w => w.got && w.keys.every(x => w.got.keys.includes(x))).map(w => ({ t: w.got.at, by: w.got.at - w.at }));
      if (!sure.length) break;
      const next = deal(shift, t => middle(sure.slice().sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t)).slice(0, 3).map(x => x.by)));
      if (next.cost >= best.cost - 1e-9) break;
      best = next;
    }
    return best;
  };
  // A whole phrase an octave out is one slip, not a page of wrong notes
  const best = [0, 12, -12].map(attempt).reduce((a, b) => b.cost < a.cost - 1 ? b : a);
  const all = best.all, right = w => !!w.got && w.keys.every(x => w.got.keys.includes(x));
  if (all.filter(right).length < Math.max(2, all.length * .4)) return null;

  // ---- beat and pauses, from the first stave's notes, which carry the tune ----
  const tune = all.filter(w => w.stave === 0 && w.got), nBars = ph.staves[0].bars.length, n = METRES[ph.metre].n;
  const opening = tune.filter(w => w.bar === tune[0].bar).map(w => w.got.at - w.at);
  const base = Math.max(-.3, Math.min(.3, middle(opening)));   // a steady sound delay is not the player's doing
  const pauses = [], hold = Math.max(.5, .35 / beat);
  // Waiting for the pulse after running ahead, or skipping notes to rejoin it, is good playing and not a pause
  tune.forEach((w, i) => {
    const late = i ? (w.got.at - tune[i - 1].got.at) - (w.at - tune[i - 1].at) : w.got.at - w.at - base;
    if (late >= hold && w.got.at - w.at - base > .35) pauses.push({ bar: w.bar, at: w.at, beat: Math.floor(w.at % n + 1e-6) + 1, first: !all.some(x => x.stave === 0 && x.bar === w.bar && x.at < w.at), late });
  });
  const bars = Array.from({ length: nBars }, (_, b) => {
    const t = tune.filter(w => w.bar === b), inBar = all.filter(w => w.bar === b);
    const off = t.length ? middle(t.map(w => w.got.at - w.at)) - base : null;
    const beatIs = off === null ? 'missing' : pauses.some(p => p.bar === b) ? 'pause' : off > .35 ? 'late' : off < -.35 ? 'early' : 'even';
    return { beat: beatIs, off, notes: inBar.every(right) };
  });
  // The beat was lost where a bar slipped further from the pulse. Holding steady a beat behind, or finding the pulse again, is not losing it.
  let was = 0;
  bars.forEach(b => {
    b.lost = b.off === null || b.beat === 'pause' || (Math.abs(b.off) > .35 && Math.abs(b.off) - Math.abs(was) > .35);
    if (b.off !== null) was = b.off;
  });
  const wrong = all.filter(w => !right(w)).map(w => ({
    bar: w.bar, stave: w.stave, i: w.i, at: w.at, want: w.keys.map(x => x - best.shift), missed: !w.got,
    octave: !!w.got && w.keys.every(x => w.got.keys.some(y => (x - y) % 12 === 0)), got: w.got ? w.got.keys : []
  })).sort((a, b) => a.at - b.at || a.stave - b.stave);
  const lost = bars.filter(b => b.lost).length, finished = bars[nBars - 1].beat !== 'missing', share = 1 - wrong.length / all.length;
  // 2 = secure, 1 = nearly, 0 = found it hard. The beat matters most.
  const mark = !finished || lost >= nBars / 2 ? 0 : pauses.length <= 1 && lost <= 1 && share >= .85 ? 2 : 1;
  // Every key pressed, for the piano roll: when, and whether it was one of the written notes
  const as = new Map();
  all.forEach(w => { if (w.got) w.got.from.forEach(n => as.set(n, w.keys.includes(n.m) ? 'right' : 'wrong')); });
  const heard = notes.map(n => ({ m: n.m, at: n.t - base, as: as.get(n) || 'extra', get held() { return ((n.src.end || n.src.t + beat) - n.src.t) / beat; } }));
  return { heard, mark, steady: !pauses.length && bars.every(b => b.beat === 'even'), finished, bars, pauses, wrong, octave: best.shift / 12 };
}
