// What is shown after an exercise is answered: bar pictures, counts, and shapes marked on the stave.
// Nothing here scores or saves anything. Colours always come with a sign, a word or a shape.
const Feedback = (() => {
const NAMES = { 1: 'semiquaver', 2: 'quaver', 3: 'dotted quaver', 4: 'crotchet', 6: 'dotted crotchet', 8: 'minim', 12: 'dotted minim', 16: 'semibreve' };
const EVEN = .25;   // a bar or note within a quarter of a beat of its length counts as even

// ---- tap the rhythm ----
// Match taps to written notes by the gaps between them, so a steady delay or an earlier slip doesn't upset what follows.
// Returns, for each written note, the index of its tap or -1.
function align(want, got, beat) {
  const SKIP = .6 * beat, n = want.length, m = got.length, best = [], from = [];
  let end = null, endCost = (n + m) * SKIP;
  for (let i = 0; i < n; i++) {
    best.push([]); from.push([]);
    for (let j = 0; j < m; j++) {
      let c = (i + j) * SKIP + Math.abs(got[j] - want[i]) * .5, f = null;
      for (let a = Math.max(0, i - 5); a < i; a++) for (let b = Math.max(0, j - 5); b < j; b++) {
        const x = best[a][b] + (i - a + j - b - 2) * SKIP + Math.abs(got[j] - got[b] - want[i] + want[a]);
        if (x < c) { c = x; f = [a, b]; }
      }
      best[i][j] = c; from[i][j] = f;
      const all = c + (n - 1 - i + m - 1 - j) * SKIP;
      if (all < endCost) { endCost = all; end = [i, j]; }
    }
  }
  const out = Array(n).fill(-1);
  for (let p = end; p; p = from[p[0]][p[1]]) out[p[0]] = p[1];
  return out;
}
// Each bar is measured from the player's own beat one, in beats. The last bar is one long note, so it only ends the bar before.
// held: when given, what is needed to judge how long notes were held: { notes: the written bars, ends: when each tap was let go, if known }
function judgeTaps(bars, metre, taps, beat, held) {
  const m = METRES[metre], notes = []; let at = 0;
  bars.forEach((b, i) => { let t = 0; b.forEach(d => { if (d > 0) notes.push({ bar: i, t: t / m.beat, at: at / m.beat, d }); t += Math.abs(d); at += Math.abs(d); }); });
  const hit = align(notes.map(x => x.at * beat), taps, beat);
  notes.forEach((x, i) => { x.tap = hit[i] < 0 ? null : taps[hit[i]] / beat; });
  if (held) {
    const lens = soundLengths(held.notes);
    notes.forEach((x, i) => { const e = hit[i] < 0 ? null : held.ends[hit[i]]; x.len = lens[i].d / m.beat; x.sounds = lens[i].d; x.tied = lens[i].tied; x.rest = lens[i].rest; x.up = e == null ? null : e / beat; });
  }
  const used = new Set(hit), extra = taps.map(t => t / beat).filter((t, i) => !used.has(i));
  const rows = bars.slice(0, -1).map((durs, i) => {
    const all = notes.filter(x => x.bar === i), next = notes.find(x => x.bar === i + 1), got = all.filter(x => x.tap != null), one = all[0].tap;
    const first = all[0].t;   // above 0 when the bar begins with a held note or is an upbeat: beat one is worked out from the first tap
    if (!got.length) return { durs, blocks: [], missed: all.map(x => x.t), extra: [], off: null };
    const zero = one != null ? one - first : got[0].tap - got[0].t, stop = next.tap == null ? null : next.tap - next.t;
    const marks = [...got, ...(stop != null ? [{ t: m.n, tap: stop }] : [])];
    const blocks = marks.slice(0, -1).map((x, k) => {
      const y = marks[k + 1], held = y.tap - x.tap, due = y.t - x.t;
      return { from: x.tap - zero, down: x.up == null ? null : x.up - x.tap, held, due, off: held - due, d: Math.abs(due * m.beat - x.d) < .01 ? x.d : 0 };
    });
    const before = notes[notes.indexOf(all[0]) - 1], carry = first > 0 && before && before.tied && before.up != null ? Math.min(before.up - zero, got[0].tap - zero) : 0;   // still held from the bar before
    return { durs, blocks, carry, missed: all.filter(x => x.tap == null).map(x => x.t), extra: extra.filter(t => t > zero && t < (stop != null ? stop : zero + m.n)).map(t => t - zero),
      last: stop == null ? got[got.length - 1].tap - zero : null, off: one == null || stop == null ? null : stop - zero - m.n };
  });
  const bad = rows.map((r, i) => r.off == null || Math.abs(r.off) >= EVEN ? i : -1).filter(i => i >= 0), hits = hit.filter(j => j >= 0).length;
  const slips = notes.length - hits + extra.length;
  const known = rows.filter(r => r.off != null), off = known.length ? known.reduce((t, r) => t + Math.abs(r.off), 0) / known.length : null;   // average bar error in beats
  return { rows, bad, slips, off, holds: held ? judgeHolds(notes) : null, want: notes.length, hit: hits, mark: bad.length > 1 || hits < notes.length / 2 ? 0 : bad.length || slips > 1 ? 1 : 2 };
}
// For each note struck: how long it sounds, with any tied notes added, and whether a rest follows
function soundLengths(notes) {
  const all = notes.flat(), out = [];
  all.forEach((x, i) => {
    if (x.rest || x.tie) return;
    let d = x.d, k = i + 1; while (all[k] && all[k].tie) d += all[k++].d;
    out.push({ d, tied: k > i + 1, rest: !!(all[k] && all[k].rest) });
  });
  return out;
}
// How long notes of a crotchet or more were held. This never changes the mark: even bars are what the exercise is about.
// A finger has to lift before it can tap again, so letting go a little early is fine. A note is measured against the gap the player
// left for it, so an uneven bar isn't counted twice.
function judgeHolds(notes) {
  const seen = notes.slice(0, -1).map((x, i) => {
    if (x.tap == null || x.up == null || notes[i + 1].tap == null) return null;
    const down = x.up - x.tap, gap = notes[i + 1].tap - x.tap, room = Math.min(x.len, gap);
    return { ...x, down, ratio: down / room, lack: Math.max(.6 * room, room - .5) - down, over: x.rest ? down - x.len : 0 };
  }).filter(Boolean), long = seen.filter(x => x.sounds >= 4);
  if (!long.length) return null;
  const mid = long.map(x => x.ratio).sort((a, b) => a - b)[Math.floor(long.length / 2)];
  const most = (a, f) => a.filter(x => f(x) > 0).sort((x, y) => f(y) - f(x))[0];
  return { light: mid < .35, short: most(long, x => x.lack), over: most(seen, x => x.over - .35) };
}
// One sentence on note lengths, or nothing if they couldn't be measured
function holdTip(j, metre, name) {
  const h = j.holds; if (!h) return '';
  if (h.light) return 'These were quick taps, which is fine for keeping the beat. Next, try staying down for as long as each note lasts.';
  if (h.short) return `You let go of the ${h.short.tied ? 'tied note' : NAMES[h.short.sounds] || 'long note'} in ${name(h.short.bar)} after about ${amount(h.short.down, metre)}. It lasts ${amount(h.short.len, metre)}.`;
  if (h.over) return `You held on into the rest in ${name(h.over.bar)}. Lift off when the note ends.`;
  return 'You held the notes for their full length too.';
}
// What gets counted: the beat, except that dotted-crotchet beats are counted in quavers
const unitOf = metre => METRES[metre].beat === 6 ? 2 : METRES[metre].beat, unitName = metre => unitOf(metre) === 2 ? 'quaver' : 'beat', per = metre => METRES[metre].beat / unitOf(metre);
function amount(beats, metre) {
  const fine = per(metre) > 1 ? 2 : 4, q = Math.max(1 / fine, Math.round(Math.abs(beats) * per(metre) * fine) / fine), w = Math.floor(q), f = { .25: '¼', .5: '½', .75: '¾' }[q - w] || '';
  return (w || '') + f + ' ' + unitName(metre) + (q > 1 ? 's' : '');
}
const verdict = (off, metre) => off == null ? 'no clear beat one' : Math.abs(off) < EVEN ? 'even' : `about ${amount(off, metre)} ${off < 0 ? 'short' : 'long'}`;
// Where the time went in an uneven bar: the note furthest out, in the same direction as the bar
function culprit(row, metre) {
  const b = row.blocks.filter(x => x.d && x.off * row.off > 0 && Math.abs(x.off) >= EVEN).sort((a, z) => Math.abs(z.off) - Math.abs(a.off))[0];
  return b ? `Most of it was on the ${NAMES[b.d]}, which got about ${amount(b.held, metre)} instead of ${amount(b.due, metre)}.` : '';
}
// notes: the written bars, to show held notes. name: what to call each bar
function tapPicture(j, metre, notes, name) {
  const m = METRES[metre], n = m.n, k = per(metre);
  const full = Math.min(n * 2, Math.max(n, ...j.rows.map(r => Math.max(0, ...r.blocks.map(b => b.from + b.held))))) * 1.04, x = v => Math.min(100, Math.max(0, v / full * 100)).toFixed(2);
  const grid = Array.from({ length: n * k }, (_, i) => `<i class="g" style="left:${x(i / k)}%"></i>`).join('') + `<i class="g end" style="left:${x(n)}%"></i>`;
  const counts = Array.from({ length: n * k }, (_, i) => `<b style="left:${x(i / k)}%">${i + 1}</b>`).join('');
  const rows = j.rows.map((r, i) => {
    let t = 0;
    const held = k => notes[i][k] && notes[i][k].tie;
    const written = r.durs.map((d, k) => { const h = `<i class="w${held(k) ? ' held' : d < 0 ? ' rest' : ''}" style="left:${x(t / m.beat)}%;width:${x(Math.abs(d) / m.beat)}%"></i>`; t += Math.abs(d); return h; }).join('');
    const mine = r.blocks.map(b => { const c = Math.abs(b.off) < EVEN ? '' : b.off < 0 ? ' short' : ' long', a = Math.max(0, b.from);
      return a >= full ? '' : `<i class="m${c}" style="left:${x(a)}%;width:${x(Math.min(full, b.from + b.held) - a)}%${b.down == null ? '' : `;--down:${(Math.min(1, Math.max(0, b.down / b.held)) * 100).toFixed(1)}%`}">${c ? `<u>${b.off < 0 ? '−' : '+'}</u>` : ''}</i>`; }).join('') + (r.carry > .05 ? `<i class="m" style="left:0;width:${x(r.carry)}%"></i>` : '');
    const dots = (r.last != null ? `<i class="m open" style="left:${x(r.last)}%"></i>` : '') + r.extra.map(t => `<i class="x" style="left:${x(t)}%"></i>`).join('') + r.missed.map(t => `<i class="o" style="left:${x(t)}%"></i>`).join('');
    return `<li><p><b>${name(i)}</b> ${verdict(r.off, metre)}</p><div class="roll" aria-hidden="true">${grid}${written}${mine}${dots}</div></li>`;
  }).join('');
  const has = f => j.rows.some(f), key = (c, t) => `<span><i class="${c}"></i>${t}</span>`, any = f => has(r => r.blocks.some(f));
  return `<div class="rolls"><div class="counts" aria-hidden="true">${counts}</div><ol>${rows}</ol><div class="key">${key('w', 'Written')}${notes.flat().some(x => x.tie) ? key('w held', 'Held on, no new tap') : ''}${any(b => b.down != null) ? key('m', 'Yours, held down') + key('m let', 'Let go') : key('m', 'Yours')}${any(b => b.off <= -EVEN) ? key('m short', '− next tap early') : ''}${any(b => b.off >= EVEN) ? key('m long', '+ next tap late') : ''}${has(r => r.missed.length) ? key('o', 'No tap') : ''}${has(r => r.extra.length) ? key('x', 'Extra tap') : ''}</div></div>`;
}
// The player's own taps over a steady click, started together so that any delay drops out
function hearTaps(bars, metre, bpm, taps, ends = []) {
  stopRun(); audio(); hush();
  const m = METRES[metre], beat = 60 / bpm, t0 = AC.currentTime + .15, by = taps[0] - Math.max(0, Math.round(taps[0] / beat)) * beat;
  for (let i = 0; i < bars.length * m.n; i++) click(t0 + i * beat, i % m.n === 0);
  taps.forEach((t, i) => piano(67, t0 + t - by, ends[i] != null ? Math.max(.1, ends[i] - t) : Math.min(1, (taps[i + 1] || t + 1) - t) * .8));
}

// ---- find the barlines ----
const sum = a => a.reduce((t, d) => t + Math.abs(d), 0);
// cuts: the note numbers that start a new bar. Returns each bar's first note, end and length in counts
// up: the length of an upbeat, which is all the first bar needs
function segments(flat, cuts, metre, up) {
  const c = [0, ...[...cuts].sort((a, b) => a - b), flat.length], unit = unitOf(metre);
  return c.slice(0, -1).map((a, i) => ({ a, z: c[i + 1], size: sum(flat.slice(a, c[i + 1])) / unit, need: up && !i ? up / unit : barSize(metre) }));
}
const barSize = metre => METRES[metre].bar / unitOf(metre);
const total = (q, metre) => { const w = Math.floor(q), u = unitName(metre); return (w || (q ? '' : '0')) + ({ .25: '¼', .5: '½', .75: '¾' }[q - w] || '') + ' ' + u + (q > 1 ? 's' : ''); };
// The counts that fall on each note, such as "2 3" on a minim or "&" on an off-beat quaver
function counts(bar, metre, from = 0) {
  const unit = unitOf(metre); let at = from;
  return bar.map(d => {
    const a = at / unit, z = (at += Math.abs(d)) / unit, s = a % 1 === .5 ? ['&'] : a % 1 ? ['·'] : [];
    for (let i = Math.ceil(a); i < z; i++) s.push(i + 1);
    return s.join(' ');
  });
}
// spots: {x, row} for each note. Draws a bracket under each bar, and the count under each note when given.
function markBars(el, spots, segs, metre, labels, says) {
  el.querySelectorAll('.bk,.ct').forEach(x => x.remove());
  const add = (c, x, y, w, t) => { const d = document.createElement('div'); d.className = c; d.style.cssText = `left:${x}px;top:${y}px;${w ? `width:${w}px` : ''}`; d.textContent = t; el.append(d); };
  segs.forEach((s, i) => {
    const ok = s.size === s.need;
    const parts = [];   // one for each line of music the bar runs over
    for (let a = s.a; a < s.z;) {
      let z = a; while (z + 1 < s.z && spots[z + 1].row === spots[a].row) z++;
      parts.push({ a, z, w: spots[z].x - spots[a].x + 22 }); a = z + 1;
    }
    const wide = parts.reduce((x, y) => y.w > x.w ? y : x);
    parts.forEach(q => add('bk' + (ok ? '' : ' odd') + (q.a > s.a ? ' from' : '') + (q.z < s.z - 1 ? ' on' : ''), spots[q.a].x - 4, spots[q.a].row * 92 + 77, q.w, q === wide ? says(s, i) : ''));
  });
  if (labels) labels.forEach((t, i) => add('ct', spots[i].x, spots[i].row * 92 + 60, 0, t));
}

// ---- shapes on the stave ----
const NS = 'http://www.w3.org/2000/svg', RED = '#b53a20', BLUE = '#1c6f84';
function draw(svg, tag, a, text) { const e = document.createElementNS(NS, tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; svg.append(e); return e; }
const write = (svg, x, y, t, more) => draw(svg, 'text', { x, y, 'font-size': 12, 'font-family': 'Lexend,sans-serif', fill: RED, stroke: 'none', ...more }, t);
// q: a shape question; d: what drawMusic returned. clue: mark the pattern without giving the name away.
function markShape(el, q, d, clue) {
  const svg = el.querySelector('svg'), sn = d.notes.flat(), at = sn.map(n => ({ x: n.getNoteHeadBeginX(), r: n.getNoteHeadEndX(), ys: n.getYs() }));
  const right = at[at.length - 1].r, flat = q.notes.flatMap((n, i) => n.p.map((p, k) => ({ p, x: at[i].x, r: at[i].r, y: at[i].ys[k] })));
  if (q.kind === 'int') {
    // Every line and space from one note to the other, counted from 1
    const [a, b] = flat, n = Math.abs(b.p - a.p), apart = q.notes.length > 1, x0 = a.r + 10, x1 = apart ? b.x - 10 : x0 + n * 15 + 6;
    draw(svg, 'line', { x1: x0, y1: a.y, x2: x1, y2: b.y, stroke: RED, 'stroke-width': 1.5, 'stroke-opacity': .35 });
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = a.y + (b.y - a.y) * i / n;
      if (clue) draw(svg, 'circle', { cx: x, cy: y, r: 3, fill: RED, stroke: 'none' });
      else write(svg, x, y + 4, i + 1, { 'text-anchor': 'middle', 'font-weight': i && i < n ? 400 : 700, stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' });
    }
  } else if (q.kind === 'inv') {
    flat.slice(1).forEach((b, i) => {
      const a = flat[i], n = b.p - a.p + 1, wide = n > 3, x = right + 8;
      draw(svg, 'path', { d: `M${x} ${a.y - 1}h6V${b.y + 1}h-6`, fill: 'none', stroke: wide ? RED : BLUE, 'stroke-width': wide ? 3 : 1.5 });
      write(svg, x + 12 + (i % 2) * 28, (a.y + b.y) / 2 + 4, ordinal(n) + (wide && !clue ? ', the wider gap' : ''), { fill: wide ? RED : BLUE, 'font-weight': wide ? 700 : 400 });
    });
  } else if (q.kind === 'line') {
    draw(svg, 'polyline', { points: flat.map(f => (f.x + f.r) / 2 + ',' + f.y).join(' '), fill: 'none', stroke: RED, 'stroke-width': 7, 'stroke-opacity': .25, 'stroke-linejoin': 'round' });
    if (!clue) flat.slice(1).forEach((b, i) => write(svg, (flat[i].x + b.r) / 2, svg.getAttribute('height') - 6, ordinal(Math.abs(b.p - flat[i].p) + 1), { 'text-anchor': 'middle', 'font-size': 11 }));
  } else {
    const root = flat.reduce((a, b) => q.ans.startsWith(noteName(b.p, q.key) + ' ') ? b : a, flat[0]), low = svg.getAttribute('height') - 6;
    flat.forEach(f => {
      const is = f === root && !clue, t = noteName(f.p, q.key), bold = { 'font-weight': is ? 700 : 400, fill: is ? RED : BLUE };
      if (q.notes.length > 1) write(svg, (f.x + f.r) / 2, low, t + (is ? ' root' : ''), { 'text-anchor': 'middle', ...bold });
      else write(svg, right + 10 + (flat.indexOf(f) % 2) * 20, f.y + 4, t + (is ? ' root' : ''), bold);
    });
  }
}
// The shape the player named, built on the same lowest note, to compare with the one shown
function asNamed(q, said) {
  const ps = q.notes.flatMap(n => n.p), low = Math.min(...ps);
  if (q.kind === 'int') { const p = [low, low + [2, 3, 4, 5, 6, 7, 8].find(n => ordinal(n) === said) - 1]; if (ps[0] > ps[1]) p.reverse(); return q.notes.length > 1 ? p.map(x => ({ d: 4, p: [x] })) : [{ d: 8, p }]; }
  if (q.kind === 'inv') return [{ d: 8, p: INVP[INV.indexOf(said)].map(x => low + x) }];
  if (q.kind === 'line') return { Scale: [0, 1, 2, 3, 4, 5, 6, 7], Arpeggio: [0, 2, 4, 7, 7, 4, 2, 0], 'Broken chord': [0, 2, 4, 2, 0, 2, 4, 2] }[said].map(x => ({ d: 2, p: [low + x] }));
  return null;
}
function compare(el, q, said, width) {
  const notes = asNamed(q, said); el.hidden = !notes; if (!notes) return;
  el.innerHTML = `<p>${q.kind === 'line' ? `${/^[AO]/.test(said) ? 'An' : 'A'} ${said.toLowerCase()}` : q.kind === 'inv' ? said : (said === 'octave' ? 'An ' : 'A ') + said} looks like this:</p><div></div>`;
  const d = drawMusic(el.lastChild, { staves: [{ clef: q.clef, bars: [notes] }], key: q.key, perLine: 1, width });
  markShape(el.lastChild, { ...q, notes }, d, false);
}

// ---- jumps by ear ----
// A staircase of scale steps: the first note, where the jump landed, and where the player thought it landed
function stairs(e) {
  const top = Math.max(e.n, e.said || 0, 5);
  return `<div class="stairs${e.up ? '' : ' down'}" role="img" aria-label="The jump covers ${e.n} notes of the scale${e.said && e.said !== e.n ? `. You said ${e.said}` : ''}">${Array.from({ length: top }, (_, i) => { const k = i + 1, c = k === 1 || k === e.n ? ' at' : k === e.said ? ' said' : k < e.n ? ' in' : '';
    return `<span class="st${c}" style="--i:${i};--h:${(e.up ? k : top - i) / top}"><small>${k === 1 ? 'start' : k === e.n ? 'landed' : k === e.said ? 'you said' : ''}</small><i>${k}</i></span>`; }).join('')}</div>`;
}
const STEP = .42;
function walk(e, el) {
  stopRun(); audio(); hush();
  const t = AC.currentTime + .08, dir = e.up ? 1 : -1;
  for (let i = 0; i < e.n; i++) piano(midi(e.p[0] + i * dir, e.key), t + i * STEP, STEP * .8);
  const s = el.querySelector('.stairs'); s.style.setProperty('--step', STEP + 's'); s.classList.remove('walk'); void s.offsetWidth; s.classList.add('walk');
}
return { EVEN, judgeTaps, holdTip, tapPicture, hearTaps, amount, culprit, segments, barSize, total, counts, markBars, markShape, compare, stairs, walk };
})();
