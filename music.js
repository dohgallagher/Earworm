// Music data: rhythm and phrase generators, notation and sound. No page logic here.
// Durations are in semiquavers (crotchet = 4). Pitches are diatonic steps: 28 = C4, 29 = D4 ...
const pick = a => a[Math.floor(Math.random() * a.length)];
const METRES = {
  '2/4': { bar: 8, beat: 4, n: 2, word: 'crotchet' }, '3/4': { bar: 12, beat: 4, n: 3, word: 'crotchet' },
  '4/4': { bar: 16, beat: 4, n: 4, word: 'crotchet' }, '3/8': { bar: 6, beat: 2, n: 3, word: 'quaver' }, '6/8': { bar: 12, beat: 6, n: 2, word: 'dotted crotchet' }
};
const CELLS = {
  1: [[4], [4], [2, 2], [8]],
  2: [[4], [2, 2], [8], [6, 2], [6, 2], [-4]],
  3: [[4], [2, 2], [6, 2], [2, 1, 1], [1, 1, 2], [1, 1, 1, 1], [3, 1], [2, 4, 2], [-4]],
  s: [[4], [2, 2], [8], [6, 2], [2, 1, 1], [1, 1, 1, 1], [3, 1], [2, -2]]   // simple semiquaver patterns and quaver rests
};
const CELLS38 = [[2], [2], [2, 2], [4], [1, 1]];
const CELLS68 = [[6], [2, 2, 2], [2, 2, 2], [4, 2], [4, 2]];
const len = c => c.reduce((s, x) => s + Math.abs(x), 0);

function makeBar(metre, level) {
  const m = METRES[metre], out = [];
  let at = 0;
  while (at < m.bar) {
    const ok = (metre === '6/8' ? CELLS68 : metre === '3/8' ? CELLS38 : CELLS[level]).filter(c =>
      at + len(c) <= m.bar && !(c[0] < 0 && at === 0) &&          // never rest on beat one
      !(c.includes(1) && out.filter(d => d === 1).length > 1) &&   // at most one or two busy beats a bar
      !(metre === '4/4' && len(c) > 4 && at % 8));                // long cells stay inside half bars
    const c = pick(ok);
    out.push(...c); at += len(c);
  }
  return out;
}
function makeRhythm(metre, level, bars = 4) {
  const r = [];
  while (r.length < bars - 1) {
    const b = makeBar(metre, level);
    if (b.length > 1 && String(b) !== String(r[r.length - 1])) r.push(b);
  }
  r.push(metre === '4/4' && level === '1' ? [8, -8] : [METRES[metre].bar]);   // no semibreves until Grade 2
  return r;
}

const asNote = d => d < 0 ? { d: -d, rest: true } : { d, p: [34] };
const upbeatOf = metre => metre === '6/8' ? 2 : METRES[metre].beat;
// Ten semiquavers have to be written as two tied notes
const lastNote = (x, d) => d === 10 ? [{ ...x, d: 6 }, { ...x, d: 4, tie: true }] : [{ ...x, d }];
// Written bars of notes, ready to draw. ties: a note held over a barline (the second half has tie: true and isn't struck), and with
// inside, another within a bar. upbeat: a short first bar, made up by the last. Returns { notes, up: length of the upbeat or 0 }.
function rhythmNotes(metre, level, { ties, inside, upbeat } = {}) {
  const bar = METRES[metre].bar, notes = makeRhythm(metre, level).map(b => b.map(asNote)), end = notes.length - 1, up = upbeat ? upbeatOf(metre) : 0;
  const struck = b => b.filter(x => !x.rest && !x.tie).length;
  if (ties) {
    const able = notes.map((b, i) => i).filter(i => i && i < end && !notes[i][0].rest && !notes[i - 1][notes[i - 1].length - 1].rest && struck(notes[i]) > 1);
    if (!able.length) return rhythmNotes(metre, level, { ties, inside, upbeat });
    notes[pick(able)][0].tie = true;
    if (inside) {
      const spots = notes.slice(0, end).flatMap(b => b.map((x, j) => [b, j])).filter(([b, j]) => j && !b[j].rest && !b[j - 1].rest && !b[j - 1].tie && struck(b) > 2);
      if (!spots.length) return rhythmNotes(metre, level, { ties, inside, upbeat });
      const [b, j] = pick(spots); b[j].tie = true;
    }
  }
  if (up) { notes.unshift((up > 2 || metre === '3/8') && Math.random() < .5 ? [asNote(up / 2), asNote(up / 2)] : [asNote(up)]); notes[end + 1] = lastNote({ p: [34] }, bar - up); }
  return { notes, up };
}
// Written bars as lengths on the beat: minus for anything not struck. An upbeat becomes the end of a full first bar.
const timed = (notes, metre, up) => notes.map((b, i) => [...(up && !i ? [up - METRES[metre].bar] : []), ...b.map(x => x.rest || x.tie ? -x.d : x.d)]);

// ---- pitch ----
const KEYS = { C: [0, {}], G: [4, { 3: 1 }], F: [3, { 6: -1 }], D: [1, { 3: 1, 0: 1 }], Bb: [-1, { 6: -1, 2: -1 }],
  A: [5, { 3: 1, 0: 1, 4: 1 }], Eb: [2, { 6: -1, 2: -1, 5: -1 }],
  Am: [5, {}], Dm: [1, { 6: -1 }], Em: [2, { 3: 1 }], Gm: [4, { 6: -1, 2: -1 }], Bm: [-1, { 3: 1, 0: 1 }] };
const isMinor = key => key.endsWith('m');
const mod7 = n => ((n % 7) + 7) % 7;
const alter = (p, key) => KEYS[key][1][mod7(p)] || 0;
const midi = (p, key = 'C') => 12 * (Math.floor(p / 7) + 1) + [0, 2, 4, 5, 7, 9, 11][mod7(p)] + alter(p, key);
// What one written note sounds like. acc: semitones added by an accidental, one for each pitch in p.
const noteMidis = (x, key) => x.p.map((p, i) => midi(p, key) + (x.acc ? x.acc[i] : 0));
const vexKey = p => 'cdefgab'[mod7(p)] + '/' + Math.floor(p / 7);
const noteName = (p, key) => 'CDEFGAB'[mod7(p)] + ({ 1: '♯', '-1': '♭' }[alter(p, key)] || '');
const keyName = k => k.replace('m', '').replace('b', '♭') + (isMinor(k) ? ' minor' : ' major');
const keySig = k => [3, 0, 4, 1, 5, 2, 6].filter(d => KEYS[k][1][d] === 1).concat([6, 2, 5, 1, 4, 0, 3].filter(d => KEYS[k][1][d] === -1)).map(d => noteName(d, k));
const ordinal = n => ['', '', '2nd', '3rd', '4th', '5th', '6th', '7th', 'octave'][n];

// five: the melody stays in one five-finger position. lh: what the left hand does when hands are together
// (one held note, two together, move, or a three-note chord). chrom: one note from outside the key.
// ties: one note held over a barline; the second half has tie: true and isn't struck. upbeat: a short first bar, made up by the
// last one. The result's upbeat is its length; in time, it is the end of a full first bar.
function makePhrase(want) {
  const { metre, level, key, hands, bars: count = 4, five, chrom, ties, upbeat, lh = { 1: 'one', 2: 'two', s: 'two' }[level] || 'three' } = want;
  const tonic = 28 + KEYS[key][0], minor = isMinor(key), m = METRES[metre];
  const rhythm = makeRhythm(metre, level).concat(count === 8 ? makeRhythm(metre, level) : []), end = rhythm.length - 1;
  const roots = (count === 8 ? pick([[0, 3, 0, 4], [0, 0, 3, 4], [0, 3, 4, 4]]) : []).concat(pick([[0, 3, 4, 0], [0, 4, 4, 0], [0, 0, 4, 0], [0, 3, 0, 0]]));
  let last = tonic, chromAt = -1;
  if (chrom) { const able = rhythm.map((d, i) => d.filter(x => x > 0).length >= 3 && roots[i] !== 4 ? i : -1).filter(i => i >= 0); if (able.length) chromAt = pick(able); }
  const bars = rhythm.map((durs, i) => {
    let root = tonic + roots[i];
    if (root > (hands === 'left' ? (tonic < 30 ? 30 : 40) : 33)) root -= 7;
    const quality = minor && roots[i] !== 4 ? ' minor' : ' major', chord = noteName(root, key), n = durs.filter(d => d > 0).length;
    let ps, label, sharp = -1;
    if (i === end) { ps = [tonic]; label = chord + ' (home)'; }
    else if (n === 1) { ps = [five ? tonic + (roots[i] === 4 ? 4 : pick([2, 4])) : root]; label = 'long ' + noteName(ps[0], key); }
    else if (five) {
      // Notes 1 to 5 of the key: steps, the home chord broken up, or one jump
      const kind = n >= 3 ? pick(['steps', 'steps', 'chord']) : 'jump';
      if (kind === 'chord') { ps = Array.from({ length: n }, (_, j) => tonic + [0, 2, 4, 2][j % 4]); label = noteName(tonic, key) + (minor ? ' minor' : ' major') + ' broken chord'; }
      else if (kind === 'jump') { const lo = tonic + pick([0, 1, 2]), hop = pick([1, 2, 2]), up = Math.random() < .6; ps = up ? [lo, lo + hop] : [lo + hop, lo]; label = ordinal(hop + 1) + (up ? ' up' : ' down'); }
      else {
        const up = last <= tonic + 2; let p = last > tonic + 4 || last < tonic ? tonic : Math.max(tonic, Math.min(tonic + 4, last + (up ? 1 : -1))), dir = up ? 1 : -1;
        ps = Array.from({ length: n }, () => { const q = p; if (p + dir > tonic + 4 || p + dir < tonic) dir = -dir; p += dir; return q; });
        label = 'steps, starting ' + (ps[1] > ps[0] ? 'up' : 'down');
      }
    }
    else if (i === chromAt) {
      // Down a semitone to a sharpened or natural note and back, then on up
      const q = [root, root + 1, root + 2, root + 3, root + 4].filter(x => midi(x, key) - midi(x - 1, key) === 2 && alter(x - 1, key) < 1);
      const s = q.length ? pick(q) : root; if (q.length) sharp = 1;
      ps = Array.from({ length: n }, (_, j) => j < 3 ? s - (j === 1) : s + 1 + (j - 3) % 4);
      label = sharp > 0 ? 'chromatic step, then home again' : 'steps';
    }
    else if (n >= 3 && (i === 0 || (minor && roots[i] === 4) || Math.random() < .5)) {
      const up = Math.random() < .65, arp = [0, 2, 4, 7, 4, 2, 0, 2].map(x => root + x), dn = [7, 4, 2, 0, 2, 4, 7, 4].map(x => root + x);
      ps = Array.from({ length: n }, (_, j) => (up ? arp : dn)[j % 8]);
      label = chord + quality + ' arpeggio';
    } else if (n >= 3) {
      const up = last <= tonic + 2; let p = up ? root : root + 4, dir = up ? 1 : -1;
      ps = Array.from({ length: n }, () => { const q = p; if (p + dir > root + 7 || p + dir < root - 1) dir = -dir; p += dir; return q; });
      label = 'steps, starting ' + (up ? 'up' : 'down');
    } else {
      const hop = pick([2, 4]); ps = [root, root + hop].slice(0, n); label = ordinal(hop + 1) + ' up';
    }
    last = ps[ps.length - 1];
    // In a minor key the seventh note is sharpened in the dominant chord, and when it only leans on the home note
    const home = mod7(tonic), lead = q => minor && mod7(q - tonic) === 6;
    const acc = ps.map((q, j) => j === sharp || (lead(q) && (roots[i] === 4 || (j > 0 && mod7(ps[j - 1]) === home && (j === n - 1 || mod7(ps[j + 1]) === home)))) ? 1 : 0);
    let j = 0;
    return { label, chord, root, dom: roots[i] === 4, notes: durs.map(d => { if (d < 0) return { d: -d, rest: true }; const x = { d, p: [ps[j]] }; if (acc[j]) x.acc = [1]; j++; return x; }) };
  });
  if (ties) {
    const able = bars.slice(1, end).map((b, i) => i + 1).filter(i => {
      const a = bars[i - 1].notes, z = a[a.length - 1], b = bars[i].notes;
      return i !== chromAt && !z.rest && !z.acc && !b[0].rest && b.filter(x => !x.rest).length > 1 && !(minor && mod7(z.p[0] - tonic) === 6);
    });
    if (!able.length) return makePhrase(want);
    const i = pick(able), a = bars[i - 1].notes;
    bars[i].notes[0] = { d: bars[i].notes[0].d, p: a[a.length - 1].p, tie: true }; bars[i].label = 'tied note, then ' + bars[i].label;
  }
  const down = by => bars.map(b => b.notes.map(x => x.rest ? x : { ...x, p: x.p.map(q => q - by) }));
  const rh = bars.map(b => b.notes);
  const low = r => { while (r > 23) r -= 7; while (r < 17) r += 7; return r; };
  const lhNote = (b, d, steps) => { const p = steps.map(x => low(b.root) + x), x = { d, p }; if (minor && b.dom && steps.includes(2)) x.acc = steps.map(z => +(z === 2)); return x; };
  const MOVE = { '2/4': [4, 4], '3/4': [8, 4], '4/4': [8, 8], '6/8': [6, 6] }[metre];
  const left = bars.map((b, i) => lh === 'move' && MOVE && i < end ? [lhNote(b, MOVE[0], [0]), lhNote(b, MOVE[1], [4])]
    : [lhNote(b, m.bar, { one: [0], three: [0, 2, 4] }[lh] || (lh === 'two' ? pick([[0, 4], [0, 2]]) : [0]))]);
  const up = upbeat ? upbeatOf(metre) : 0;
  if (up) {
    rh[end] = lastNote(rh[end][0], m.bar - up); left[end] = lastNote(left[end][0], m.bar - up);   // the last bar gives up the upbeat's length
    rh.unshift([{ d: up, p: [tonic - 3] }]); left.unshift([{ d: up, rest: true }]);
    bars.unshift({ label: 'upbeat', notes: rh[0] }); bars[end + 1].notes = rh[end + 1];
  }
  const staves = hands === 'left' ? [{ clef: 'bass', bars: down(tonic < 30 ? 7 : 14) }]
    : hands === 'right' ? [{ clef: 'treble', bars: rh }]
    : [{ clef: 'treble', bars: rh }, { clef: 'bass', bars: left }];
  return { metre, key, staves, upbeat: up, labels: bars.map((b, i) => hands === 'both' && i < bars.length - 1 ? b.label + (lh === 'three' ? ' over ' + b.chord + ' chord' : '') : b.label) };
}

// ---- notation ----
const VF = Vex.Flow;
const DUR = { 1: '16', 2: '8', 3: '8d', 4: 'q', 6: 'qd', 8: 'h', 12: 'hd', 16: 'w' };
function vexNotes(list, clef, rhythmOnly, key = 'C') {
  const shown = {};   // accidentals already in force in this bar
  return list.map(x => {
    const dur = DUR[x.d], rest = clef === 'bass' ? 'd/3' : 'b/4';
    const sn = new VF.StaveNote({ clef, auto_stem: !rhythmOnly, stem_direction: rhythmOnly ? 1 : undefined,
      keys: x.rest ? [rest] : x.p.map(vexKey), duration: dur.replace('d', '') + (dur.includes('d') ? 'd' : '') + (x.rest ? 'r' : '') });
    if (dur.includes('d')) VF.Dot.buildAndAttach([sn], { all: true });
    if (!x.rest && !rhythmOnly) x.p.forEach((p, i) => {
      const a = alter(p, key) + (x.acc ? x.acc[i] : 0);
      if (a !== (p in shown ? shown[p] : alter(p, key))) { sn.addModifier(new VF.Accidental({ '-1': 'b', 0: 'n', 1: '#', 2: '##' }[a]), i); shown[p] = a; }
    });
    return sn;
  });
}
// staves: [{clef, bars:[[{d,p}|{d,rest}]]}]. Returns {groups: one SVG group per bar, notes: VexFlow notes per bar, lineOf: the line each bar is on,
// sysH: the height of a line, scale: screen pixels for each of those}
function drawMusic(el, { staves, metre, key = 'C', labels, perLine, noBars, width, upbeat, small }) {
  el.textContent = '';
  const room = Math.floor(width || el.clientWidth || 340), W = small ? Math.round(room * 1.2) : room, nb = staves[0].bars.length;
  const busy = Math.max(...staves[0].bars.map(b => b.length)), L = staves.length > 1 ? 20 : 6;
  perLine = perLine || (room < 560 ? (busy > 6 ? 1 : 2) : busy > 8 ? 2 : 4);
  const rhythmOnly = staves[0].clef === 'percussion';
  // Two staves sit closer together, so that more of a long phrase is in view at once
  const gap = rhythmOnly ? 92 : staves.length > 1 ? 96 : 112, sysH = gap * staves.length + (labels ? 26 : 0) + (rhythmOnly ? 0 : 14),
    fewer = perLine > 2 ? 2 : 1, extra = upbeat ? 1 : 0, lines = Math.ceil((nb - extra) / perLine), wide = b => extra && !b ? .4 : 1, held = staves.map(() => null);   // an upbeat shares the first line
  const r = new VF.Renderer(el, VF.Renderer.Backends.SVG);
  r.resize(W, sysH * lines + 14);
  const ctx = r.getContext(), groups = [], all = [], lineOf = []; let tight = false;
  const svg = el.querySelector('svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Music, ' + (metre || '') + (rhythmOnly ? '' : ' ' + keyName(key)));
  for (let l = 0; l < lines; l++) {
    const first = l ? l * perLine + extra : 0, after = Math.min((l + 1) * perLine + extra, nb), y = l * sysH + (rhythmOnly ? -8 : 4);
    const heads = staves.map(s => {
      const st = new VF.Stave(L, y, W - L - 8);
      if (!rhythmOnly) st.addClef(s.clef);
      if (!rhythmOnly && key !== 'C') st.addKeySignature(key);
      if (l === 0 && metre) st.addTimeSignature(metre);
      return st.getNoteStartX() - L;
    });
    const lead = Math.max(...heads), bw = (W - L - 8 - lead) / (Math.min(perLine, nb - extra) + (l ? 0 : extra * .4)); let along = 0;
    for (let b = first; b < after; b++) {
      const i = b - first, x = i ? L + lead + along : L, w = bw * wide(b) + (i ? 0 : lead), sts = [];
      along += bw * wide(b);
      staves.forEach((s, k) => {
        const st = new VF.Stave(x, y + k * gap, w);
        if (rhythmOnly) st.setConfigForLines([0, 0, 1, 0, 0].map(v => ({ visible: !!v })));
        if (!i) { if (!rhythmOnly) st.addClef(s.clef); if (!rhythmOnly && key !== 'C') st.addKeySignature(key); if (!l && metre) st.addTimeSignature(metre); }
        if (noBars) { st.setBegBarType(VF.Barline.type.NONE); st.setEndBarType(VF.Barline.type.NONE); }
        else if (b === nb - 1) st.setEndBarType(VF.Barline.type.END);
        st.setContext(ctx).draw(); sts.push(st);
      });
      if (sts[1] && !i) { new VF.StaveConnector(sts[0], sts[1]).setType('brace').setContext(ctx).draw(); new VF.StaveConnector(sts[0], sts[1]).setType('singleLeft').setContext(ctx).draw(); }
      const startX = Math.max(...sts.map(s => s.getNoteStartX())); sts.forEach(s => s.setNoteStartX(startX));
      const g = ctx.openGroup('bar'); groups.push(g);
      const voices = staves.map((s, k) => {
        const ns = vexNotes(s.bars[b], s.clef === 'percussion' ? 'treble' : s.clef, rhythmOnly, key);
        const v = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(ns).setStave(sts[k]);
        return { v, ns, beams: VF.Beam.generateBeams(ns, { groups: [metre === '6/8' || metre === '3/8' ? new VF.Fraction(3, 8) : new VF.Fraction(1, 4)], stem_direction: rhythmOnly ? 1 : undefined, flat_beams: rhythmOnly }) };
      });
      const f = new VF.Formatter(); voices.forEach(o => f.joinVoices([o.v]));
      f.format(voices.map(o => o.v), Math.max(40, x + w - startX - 22));
      voices.forEach((o, k) => { o.v.draw(ctx, sts[k]); o.beams.forEach(q => q.setContext(ctx).draw()); });
      voices.forEach((o, k) => staves[k].bars[b].forEach((n, j) => {
        const tie = (a, z) => new VF.StaveTie({ first_note: a, last_note: z, first_indices: [0], last_indices: [0] }).setContext(ctx).draw(), next = staves[k].bars[b + 1];
        if (n.tie) tie(j ? o.ns[j - 1] : i ? held[k] : null, o.ns[j]);      // at the start of a line, only the end of the curve shows
        if (j === o.ns.length - 1) { held[k] = o.ns[j]; if (b === after - 1 && next && next[0].tie) tie(o.ns[j], null); }
      }));
      ctx.closeGroup(); lineOf.push(l);
      tight = tight || voices.some(o => o.ns[o.ns.length - 1].getNoteHeadEndX() > x + w - 5);
      all.push(voices[0].ns);
      if (labels) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', (i ? x : startX) + 4); t.setAttribute('y', y + gap * staves.length + 18); t.setAttribute('font-size', 13); t.setAttribute('fill', '#b53a20'); t.setAttribute('font-family', 'Lexend,sans-serif');
        const words = labels[b].split(' '), max = Math.floor((w - (i ? 0 : lead)) / 7); let row = '', dy = 0;
        const put = s => { const q = document.createElementNS(t.namespaceURI, 'tspan'); q.setAttribute('x', t.getAttribute('x')); q.setAttribute('dy', dy); dy = 15; q.textContent = s; t.append(q); };
        words.forEach(wd => { if ((row + ' ' + wd).length > max && row) { put(row); row = wd; } else row = row ? row + ' ' + wd : wd; }); put(row);
        svg.append(t);
      }
    }
  }
  // Notes have run into the next barline: draw it a little smaller, or failing that with fewer bars on each line
  if (tight && !noBars && !(small && perLine === 1)) return drawMusic(el, { staves, metre, key, labels, perLine: small ? fewer : perLine, width: room, upbeat, small: !small });
  if (small) { svg.setAttribute('viewBox', `0 0 ${W} ${sysH * lines + 14}`); svg.style.width = room + 'px'; svg.style.height = (sysH * lines + 14) / 1.2 + 'px'; }
  return { groups, notes: all, perLine, lineOf, sysH, scale: small ? 1 / 1.2 : 1 };
}
const rhythmStaves = bars => [{ clef: 'percussion', bars }];

// ---- sound ----
let AC = null, live = [];
function audio() {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state !== 'running') AC.resume();
  return AC;
}
function hush() { live.forEach(o => { try { o.stop(); } catch (e) {} }); live = []; }
function tone(freq, t, dur, vol, type = 'triangle') {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02); live.push(o);
}
function piano(m, t, dur, vol = .22) {
  const f = 440 * Math.pow(2, (m - 69) / 12);
  tone(f, t, dur + .35, vol); tone(f * 2, t, dur * .6 + .1, vol * .25, 'sine');
}
// A piano note that lasts until the function it returns is called
function pianoDown(m, vol = .18) {
  const f = 440 * Math.pow(2, (m - 69) / 12), t = AC.currentTime, g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(vol * .15, t + 5);
  g.connect(AC.destination);
  const os = [[f, 'triangle', 1], [f * 2, 'sine', .25]].map(([freq, type, v]) => {
    const o = AC.createOscillator(), h = AC.createGain(); o.type = type; o.frequency.value = freq; h.gain.value = v;
    o.connect(h).connect(g); o.start(t); o.stop(t + 12); live.push(o); return o;
  });
  return () => {
    const now = AC.currentTime;
    if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(now); else { const v = g.gain.value; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(v, now); }
    g.gain.setTargetAtTime(0.0001, now, .07);
    os.forEach(o => { try { o.stop(now + .5); } catch (e) {} });
  };
}
const click = (t, strong) => tone(strong ? 1500 : 950, t, .06, strong ? .4 : .2, 'square');
// How long sound takes to reach the player. Some phones report nonsense, so anything unlikely counts as none.
const soundDelay = () => AC.outputLatency > 0 && AC.outputLatency < .6 ? AC.outputLatency : 0;
// An event's time in ms. Some devices stamp piano keys on another clock: then the moment it arrived is used.
const eventMs = ms => { const now = performance.now(); return ms > now - 1000 && ms < now + 50 ? ms : now; };
// Turn an event's clock into the time the player was hearing, allowing for speaker delay
let stalled = null;   // set by startRun when the sound's clock has stopped: how far the device's clock was ahead of it, in seconds
function heardAt(ms) {
  ms = eventMs(ms);
  if (stalled !== null) return ms / 1000 - stalled - soundDelay();
  const plain = AC.currentTime - soundDelay() - (performance.now() - ms) / 1000, s = AC.getOutputTimestamp ? AC.getOutputTimestamp() : null;
  const exact = s && s.performanceTime > 0 ? s.contextTime + (ms - s.performanceTime) / 1000 : NaN;
  return Math.abs(exact - plain) < .6 ? exact : plain;
}
