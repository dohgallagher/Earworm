// The picture after a phrase played on a connected piano: the music on one long line, and under it a piano roll with what was
// played laid over what was written. Both share one time scale and sit in one box, so they scroll sideways together.
// Uses VexFlow and the music helpers in music.js. Nothing is saved.
const PianoRoll = (() => {
const GUTTER = 38, black = m => [1, 3, 6, 8, 10].includes(m % 12);

// Every written note, with ties joined up. Times are in semiquavers from the start of the first full bar's place in time.
function writtenNotes(ph) {
  const from = ph.upbeat ? METRES[ph.metre].bar - ph.upbeat : 0, out = [];
  ph.staves.forEach((s, k) => {
    let at = from, last = [];
    s.bars.forEach((bar, b) => bar.forEach((x, i) => {
      if (x.tie) last.forEach(n => { n.d += x.d; });
      else { last = x.rest ? [] : noteMidis(x, ph.key).map(m => ({ m, at, d: x.d, bar: b, stave: k, i })); out.push(...last); }
      at += x.d;
    }));
  });
  return out;
}
// Draws the music on one line with every note placed by its time. Returns where time 0 falls and the width needed.
function drawLine(el, ph, px) {
  const { staves, metre, key, upbeat } = ph, m = METRES[metre], nb = staves[0].bars.length, L = staves.length > 1 ? 20 : 6, gap = staves.length > 1 ? 96 : 112;
  const from = upbeat ? m.bar - upbeat : 0, probe = staves.map(s => { const st = new VF.Stave(L, 0, 400); st.addClef(s.clef); if (key !== 'C') st.addKeySignature(key); st.addTimeSignature(metre); return st.getNoteStartX(); });
  const pad = b => staves.some(s => { const n = s.bars[b] && s.bars[b][0]; return n && n.acc && n.acc.some(a => a); }) ? 17 : 9;   // from a barline to its first note: more for an accidental
  const zero = Math.max(...probe, GUTTER) + 22 - from * px, x = t => zero + t * px;   // x(t) is the left edge of a note at time t
  const lens = staves[0].bars.map(b => b.reduce((t, n) => t + n.d, 0)), end = from + lens.reduce((a, b) => a + b, 0), W = x(end) + 4, H = gap * staves.length + 6;
  const r = new VF.Renderer(el, VF.Renderer.Backends.SVG); r.resize(W, H);
  const ctx = r.getContext(), groups = [], held = staves.map(() => null); let at = from;
  for (let b = 0; b < nb; b++) {
    const left = b ? x(at) - pad(b) : L, right = x(at + lens[b]) - pad(b + 1);
    const sts = staves.map((s, k) => {
      const st = new VF.Stave(left, k * gap - 4, right - left);
      if (!b) { st.addClef(s.clef); if (key !== 'C') st.addKeySignature(key); st.addTimeSignature(metre); }
      if (b === nb - 1) st.setEndBarType(VF.Barline.type.END);
      st.setContext(ctx).draw(); return st;
    });
    if (sts[1] && !b) ['brace', 'singleLeft'].forEach(t => new VF.StaveConnector(sts[0], sts[1]).setType(t).setContext(ctx).draw());
    const g = ctx.openGroup('bar'); groups.push(g);
    const voices = staves.map((s, k) => {
      const ns = vexNotes(s.bars[b], s.clef, false, key), v = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(ns).setStave(sts[k]);
      return { v, ns, beams: VF.Beam.generateBeams(ns, { groups: [metre === '6/8' || metre === '3/8' ? new VF.Fraction(3, 8) : new VF.Fraction(1, 4)] }) };
    });
    const f = new VF.Formatter(); voices.forEach(o => f.joinVoices([o.v])); f.format(voices.map(o => o.v), 100);
    voices.forEach((o, k) => { let t = at; o.ns.forEach((n, j) => { n.setStave(sts[k]); const c = n.getTickContext(); c.setX(c.getX() + x(t) - n.getAbsoluteX()); t += staves[k].bars[b][j].d; }); });
    voices.forEach((o, k) => { o.v.draw(ctx, sts[k]); o.beams.forEach(q => q.setContext(ctx).draw()); });
    voices.forEach((o, k) => o.ns.forEach((n, j) => {
      if (staves[k].bars[b][j].tie && held[k]) new VF.StaveTie({ first_note: held[k], last_note: n, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
      held[k] = n;
    }));
    ctx.closeGroup(); at += lens[b];
  }
  el.firstChild.setAttribute('aria-hidden', 'true');
  return { x, from, end, width: W, groups, lens };
}
// f: what followPhrase found. wrong: the written notes that differed. name: what to call each bar
function show(el, ph, f, wrong, name) {
  const m = METRES[ph.metre], want = writtenNotes(ph), small = Math.min(...want.map(n => n.d)), px = small <= 1 ? 22 : 16;
  // How long a key was held, in semiquavers. One still down when the picture is drawn is shown up to now.
  const mine = f.heard.map(h => ({ m: h.m, at: h.at * m.beat, d: Math.max(.5, h.held * m.beat), as: h.as }));
  const all = [...want, ...mine].map(n => n.m), lo = Math.min(...all) - 2, hi = Math.max(...all) + 2, row = hi - lo > 26 ? 8 : 10, top = n => (hi - n) * row;
  el.innerHTML = '<div class="duo" tabindex="0" role="region" aria-label="The music, with a piano roll under it. Scrolls sideways."><div class="duoIn"><div class="duoMusic"></div><div class="duoRoll" aria-hidden="true"></div></div></div>';
  const d = drawLine(el.querySelector('.duoMusic'), ph, px), x = d.x, late = Math.max(d.end, ...mine.map(n => Math.min(n.at + n.d, d.end + m.bar * 2)));
  const W = Math.max(d.width, x(late) + 10), H = (hi - lo + 1) * row, box = (c, l, t, w, h, s = '') => `<i class="${c}" style="left:${l.toFixed(1)}px;top:${t}px;width:${w.toFixed(1)}px;height:${h}px">${s}</i>`;
  let h = '', keys = '';
  for (let n = lo; n <= hi; n++) {
    if (black(n)) h += box('dark', 0, top(n), W, row);
    keys += `<b class="${black(n) ? 'dark' : ''}" style="top:${top(n)}px;height:${row}px">${n % 12 ? '' : 'C' + (n / 12 - 1)}</b>`;
  }
  const unit = m.beat === 6 ? 2 : m.beat;
  for (let t = Math.ceil(d.from / unit) * unit; t < late; t += unit) h += box(t % m.bar ? 'beat' : 'bar', x(t), 0, 1, H);
  const off = n => wrong.some(w => w.bar === n.bar && w.stave === n.stave && w.i === n.i);
  want.forEach(n => { h += box('want' + (off(n) ? ' not' : ''), x(n.at), top(n.m), n.d * px - 1, row); });
  const inset = 2;
  mine.forEach(n => { if (x(n.at) < W) h += box('mine ' + n.as, x(n.at), top(n.m) + inset, Math.min(n.d * px, W - x(n.at)), row - inset * 2, n.as === 'right' ? '' : '<u>×</u>'); });
  let at = d.from; const names = d.lens.map((l, b) => { const s = `<span style="left:${x(at).toFixed(1)}px">${name(b)}</span>`; at += l; return s; }).join('');
  el.querySelector('.duoIn').style.width = W + 'px';
  el.querySelector('.duoRoll').innerHTML = `<div class="duoNames">${names}</div><div class="duoGrid" style="height:${H}px">${h}<div class="duoKeys" style="height:${H}px">${keys}</div></div>`;
  wrong.forEach(w => {
    const ns = d.groups[w.bar].querySelectorAll('.vf-stavenote'), skip = ph.staves.slice(0, w.stave).reduce((s, v) => s + v.bars[w.bar].length, 0);
    if (ns[skip + w.i]) ns[skip + w.i].classList.add('stray');
  });
  el.insertAdjacentHTML('beforeend', `<div class="duoKey"><span><i class="want"></i>Written</span><span><i class="mine right"></i>You played</span>${mine.some(n => n.as !== 'right') ? '<span><i class="mine wrong"><u>×</u></i>A different note</span>' : ''}</div>`);
  // Say that there is more to see, for touch screens with no scroll bar
  const duo = el.querySelector('.duo');
  if (duo.scrollWidth > duo.clientWidth + 4) el.insertAdjacentHTML('afterbegin', '<p class="soft duoHint">Slide sideways to follow the music.</p>');
}
return { show, writtenNotes };
})();
