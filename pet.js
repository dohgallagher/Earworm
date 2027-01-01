// The hamster, its cage, and the stars that furnish it. Uses $, S, save, dayKey and PLAN from app.js, and piano() from music.js.
// Most stars are for trying: finishing and keeping going. A few are for accuracy, and a wrong answer never costs any. The hamster is never hungry, sad or lost.
// Only the functions named in the return at the foot are visible to app.js.
const { earn, accuracyStars, planBonus, petRules, keptGoing, secondGo, paying, paintStars, paintPetCard, showCage, leaveCage } = (() => {
const PAY = { tap: 1, hunt: 1, ear: 1, beat: 1, play: 2 };            // stars each time
const EVERY = { shapes: 2 };                 // one star for every so many
const PLAN_BONUS = 5, WELCOME = 0;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function pet() {
  const p = S.pet = S.pet || {};            // the same object every time, so changes made through it stick
  if (!p.own) Object.assign(p, { name: '', stars: WELCOME, own: [], wear: [] }, p);
  return p;
}
const petName = () => pet().name || 'Your hamster';
const has = id => pet().own.includes(id);
// Owned and on show. pet().away lists what has been put away; older saves don't have it.
const out = id => has(id) && !(pet().away || []).includes(id);

// ---- earning ----
// Called by done() with today's count for that activity. Each activity pays up to twice its share of the daily plan.
const paying = (k, n) => n <= 2 * ((PLAN.find(a => a[0] === k) || [])[3] || 3);
function earn(k, n) {
  if (paying(k, n)) addStars(EVERY[k] ? +(n % EVERY[k] === 0) : PAY[k] || 1);
  planBonus();
}
// Pays once a day, when today's plan is complete. Safe to call at any time.
function planBonus() {
  const d = S.days[dayKey()] || {}, p = pet();
  if (p.bonusDay === dayKey() || !PLAN.every(([a, , , m]) => (d[a] || 0) >= m)) return;
  p.bonusDay = dayKey(); addStars(PLAN_BONUS, 'The whole plan done');
}
// Called by outcome() with a measured result, after done(). r is 2 for secure, 1 for nearly, 0 for worth revisiting.
// A secure phrase pays one star; anywhere else, every two secure answers do. Self-ratings never pay, so they can be honest.
const rated = {};
function accuracyStars(k, o) {
  const n = (S.days[dayKey()] || {})[k] || 0, turn = dayKey() + ':' + n, p = pet();
  if (!n || !o || o.self || rated[k] === turn) return;   // once for each exercise finished
  rated[k] = turn;
  if (o.r !== 2 || !paying(k, n)) return;
  if (k !== 'play') { p.spot = (p.spot || 0) + 1; save(); }
  if (k === 'play' || p.spot % 2 === 0) addStars(1, 'Spot on');
}
// One more for tapping on through to the last bar, whatever the taps were like
function keptGoing(taps, notes, lastBar, count) {
  if (taps.length >= notes / 2 && taps[taps.length - 1] >= lastBar && paying('tap', count)) addStars(1, 'You kept going');
}
// A phrase counts after one go. Playing it again with the app, or whatever goes are left, pays one more. count: which phrase of the day it was
const secondGo = count => { if (paying('play', count)) addStars(1, 'Played it again'); };
let toastSum = 0, toastTimer = 0;
function addStars(n, why) {
  if (!n) return;
  pet().stars += n; save(); paintStars();
  toastSum += n;
  const t = $('toast');
  t.textContent = `${why ? why + ': ' : ''}+${toastSum} ★`; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.remove('on'); toastSum = 0; }, 2200);
}
function paintStars() {
  const n = pet().stars;
  $('starBtn').innerHTML = `<span aria-hidden="true">★</span> ${n}`; $('starBtn').setAttribute('aria-label', `${n} stars. Visit the cage`);
}
function paintPetCard() {
  paintStars();
  const p = pet();
  $('petCard').innerHTML = `<svg viewBox="-48 -138 96 114" aria-hidden="true">${upright('c', p.wear)}</svg><span><b>${p.name ? `Visit ${esc(p.name)}` : 'Someone is waiting to meet you'}</b><small>${p.stars} ${p.stars === 1 ? 'star' : 'stars'} to spend</small></span>`;
}

// ---- drawing the hamster ----
// Each pose stands on (0,0). Side pose faces right.
const TAUPE = '#a58d7d', TAN = '#c0a594', DARK = '#57504f', PINK = '#efb0a7', NOSE = '#dd7f79', WHITE = '#fffdf9';
const at = (x, y, art, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
const CLOTHES = {
  bow: '<path d="M0 0-13-8V8zM0 0 13-8V8z" fill="#ff8266"/><circle r="4" fill="#d8532f"/>',
  hat: '<path d="M-16 0Q-6-20 4-40 8-18 17 0z" fill="#5a4bb0"/><ellipse rx="25" ry="6" fill="#483b96"/><path d="M-15-4Q0 3 16-4L14-9Q0-3-13-9z" fill="#ffd34d"/><path d="m2-24 1.5 3.5 3.8.3-2.9 2.5.9 3.7L2-16l-3.3 2 .9-3.7-2.9-2.5 3.8-.3z" fill="#ffd34d"/>',
  party: '<path d="M-14 3L0-36 14 3Q0 8-14 3z" fill="#e0679a"/><path d="M-10-9L8-14 10-8-12-2zM-5-22 4-25 6-19-7-15z" fill="#ffd34d"/><circle cy="-37" r="5" fill="#8be0c5"/>',
  crown: '<path d="M-19 3L-21-19-10-9 0-25 10-9 21-19 19 3Q0 8-19 3z" fill="#ffd34d"/><path d="M-19 3Q0 8 19 3L19.5-3Q0 2-19.5-3z" fill="#e5a92c"/><circle cx="0" cy="-8" r="3.5" fill="#e8434f"/><circle cx="-11" cy="-5" r="2.5" fill="#4cc19c"/><circle cx="11" cy="-5" r="2.5" fill="#4cc19c"/>',
  flower: [0, 72, 144, 216, 288].map(a => `<ellipse cy="-8" rx="5.5" ry="7.5" fill="#ffc2da" transform="rotate(${a})"/>`).join('') + '<circle r="5" fill="#ffd34d"/>',
  medal: '<path d="M-13-17-3 0H3L13-17H7L0-6-7-17z" fill="#3c78c8"/><circle cy="5" r="9" fill="#ffd34d"/><circle cy="5" r="6" fill="#e5a92c"/><path d="M0 0 1.5 3.5 5 4 2.3 6.5 3 10 0 8-3 10-2.3 6.5-5 4-1.5 3.500z" fill="#fff3c4"/>'
};
// Only one thing at a time in each slot. up and side are the art on each pose.
const WEAR = {
  bow: { slot: 'neck', up: at(0, -46, CLOTHES.bow), side: at(26, -18, CLOTHES.bow, .8) },
  scarf: { slot: 'neck', up: '<path d="M7-44 19-16 8-12-1-42z" fill="#c93a45"/><path d="M-27-57Q0-36 27-57L28-46Q0-26-28-46z" fill="#e8434f"/><path d="M-12-46l-2 9M0-43v9M12-46l2 9M10-24l8-3" stroke="#fff" stroke-width="2.5"/>', side: '<path d="M14-22 2-2 12 2 24-18z" fill="#c93a45"/><path d="M9-36Q16-17 42-19L41-9Q12-6 2-29z" fill="#e8434f"/><path d="M11-26l-5 6M20-19l-3 8M31-18l-1 9" stroke="#fff" stroke-width="2.5"/>' },
  medal: { slot: 'neck', up: at(0, -32, CLOTHES.medal), side: at(27, -10, CLOTHES.medal, .75) },
  shades: { slot: 'eyes', up: '<path d="M-27-82H27" stroke="#222" stroke-width="3"/><path d="M-26-83h22q2 15-10 15T-26-83zM26-83H4q-2 15 10 15T26-83z" fill="#222"/><path d="M-21-79l6 0M9-79l6 0" stroke="#8fd3ff" stroke-width="2.5" stroke-linecap="round"/>', side: '<path d="M25-53 40-52" stroke="#222" stroke-width="3"/><path d="M37-55h19q2 15-8 15T37-55z" fill="#222"/><path d="M42-51h5" stroke="#8fd3ff" stroke-width="2.5" stroke-linecap="round"/>' },
  hat: { slot: 'head', up: at(0, -97, CLOTHES.hat), side: at(37, -64, CLOTHES.hat, 1, 12) },
  party: { slot: 'head', up: at(0, -99, CLOTHES.party), side: at(38, -65, CLOTHES.party, 1, 14) },
  crown: { slot: 'head', up: at(0, -98, CLOTHES.crown), side: at(38, -64, CLOTHES.crown, .9, 14) },
  flower: { slot: 'head', up: at(20, -95, CLOTHES.flower), side: at(33, -67, CLOTHES.flower) },
  phones: { slot: 'head', up: '<path d="M-31-76C-36-113 36-113 31-76" stroke="#33414f" stroke-width="6" fill="none"/><rect x="-39" y="-88" width="12" height="25" rx="6" fill="#4cc19c"/><rect x="27" y="-88" width="12" height="25" rx="6" fill="#4cc19c"/>', side: '<path d="M24-52C22-76 40-78 46-62" stroke="#33414f" stroke-width="5" fill="none"/><circle cx="24" cy="-50" r="11" fill="#4cc19c"/><circle cx="24" cy="-50" r="5" fill="#35a583"/>' }
};
// only: the ids to draw. Left out, everything is drawn and dress() hides what isn't worn.
const clothes = (pose, neck, only) => Object.entries(WEAR).filter(([id, w]) => (w.slot === 'neck') === neck && (!only || only.includes(id))).map(([id, w]) => `<g class="worn w-${id}">${w[pose]}</g>`).join('');
const eye = (x, y, r) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#1d1a1c"/><circle cx="${x + r * .3}" cy="${y - r * .4}" r="${r * .33}" fill="#fff"/></g>`;
function upright(id, only) {
  return `<defs><clipPath id="${id}u"><path d="M0-66C24-66 35-42 35-24 35-7 22 0 0 0S-35-7-35-24C-35-42-24-66 0-66z"/></clipPath><clipPath id="${id}uh"><path d="M0-100c17 0 31 11 32 27 1 15-14 25-32 25s-33-10-32-25c1-16 15-27 32-27z"/></clipPath></defs>
  <ellipse cx="-15" cy="-2" rx="11" ry="5" fill="${PINK}"/><ellipse cx="15" cy="-2" rx="11" ry="5" fill="${PINK}"/>
  <g clip-path="url(#${id}u)"><rect x="-40" y="-70" width="80" height="72" fill="${WHITE}"/><path d="M-40-26Q-20-16-6-20 14-32 40-36V4H-40z" fill="${TAUPE}"/><path d="M16-4Q20-20 40-22V4H14z" fill="${DARK}" opacity=".75"/><ellipse cx="30" cy="-46" rx="5" ry="7" fill="${DARK}" opacity=".7"/><path d="M-40-72H40V-54Q16-36-2-38-20-40-40-56z" fill="${DARK}"/></g>
  <path d="M-29-85C-36-98-33-110-22-118-14-110-10-102-11-92z" fill="${TAUPE}"/><path d="M-26-88C-30-98-28-105-22-111-18-104-16-98-17-92z" fill="${PINK}"/>
  <path d="M12-93C12-108 24-114 32-108 40-101 36-87 26-82z" fill="${TAUPE}"/><path d="M17-93C18-103 25-107 30-103 34-98 32-91 26-87z" fill="${PINK}"/>
  <g clip-path="url(#${id}uh)"><rect x="-36" y="-102" width="72" height="56" fill="${TAUPE}"/><path d="M-15-104H17Q16-90 2-86-12-90-15-104z" fill="${DARK}"/><ellipse cx="0" cy="-64" rx="21" ry="16" fill="${TAN}"/><ellipse cx="0" cy="-62" rx="13" ry="11" fill="#f0cabd"/></g>
  <g class="cheeks"><ellipse cx="-22" cy="-62" rx="11" ry="10" fill="${TAN}"/><ellipse cx="22" cy="-62" rx="11" ry="10" fill="${TAN}"/></g>
  <path d="M-12-62-34-66M-12-59-33-57M12-62 34-66M12-59 33-57" stroke="#fff" stroke-opacity=".75" fill="none"/>
  ${eye(-14, -76, 5)}${eye(14, -76, 5)}<path d="M-4-69Q0-71 4-69 3-64 0-63-3-64-4-69z" fill="${NOSE}"/><path d="M0-63v4M-5-57Q-2-55 0-59 2-55 5-57" stroke="#8d5a54" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  ${clothes('up', true, only)}<g class="held"></g>
  <g class="paws"><ellipse cx="-9" cy="-40" rx="5" ry="6.5" fill="${PINK}"/><ellipse cx="9" cy="-40" rx="5" ry="6.5" fill="${PINK}"/></g>${clothes('up', false, only)}`;
}
const leg = (c, x, y, col) => `<g transform="translate(${x} ${y})"><g class="leg ${c}"><path d="M-6-6H6L5 8H-4z" fill="${col}"/><ellipse cx="3" cy="10" rx="8" ry="4" fill="${PINK}"/></g></g>`;
function side(id, only) {
  return `<defs><clipPath id="${id}s"><path d="M-52-28C-52-52-30-64-6-62 18-61 34-50 36-32 36-16 20-8-8-8-36-8-52-12-52-28z"/></clipPath><clipPath id="${id}sh"><path d="M14-44C15-62 31-68 43-62 53-57 66-44 66-35 66-25 48-20 34-22 20-24 13-32 14-44z"/></clipPath></defs>
  <path d="M-50-22q-9 1-9-5" stroke="${PINK}" stroke-width="5" stroke-linecap="round" fill="none"/>
  ${leg('a', -24, -12, DARK)}${leg('b', 22, -12, '#d9d3cc')}
  <g clip-path="url(#${id}s)"><rect x="-56" y="-66" width="96" height="62" fill="${WHITE}"/><path d="M-56-68H-20Q-8-44-24-28-34-16-30-4H-56z" fill="${TAUPE}"/><path d="M-56-34Q-40-34-36-4H-56z" fill="${DARK}" opacity=".7"/><ellipse cx="-4" cy="-56" rx="7" ry="5" fill="${DARK}" opacity=".8"/><path d="M12-68H44V-4H30Q14-14 12-34z" fill="${DARK}"/></g>
  ${leg('b', -32, -12, TAUPE)}${leg('a', 15, -12, WHITE)}
  <path d="M34-58C36-72 44-76 50-72 51-64 47-58 42-55z" fill="#8b7568"/>
  <g clip-path="url(#${id}sh)"><rect x="8" y="-70" width="62" height="52" fill="${TAUPE}"/><path d="M18-70H46Q42-55 28-52 20-52 12-44z" fill="${DARK}"/><ellipse cx="58" cy="-33" rx="15" ry="13" fill="#f0cabd"/></g>
  <g class="cheeks"><ellipse cx="38" cy="-30" rx="11" ry="9" fill="${TAN}"/></g>
  <path d="M15-50C6-64 12-76 23-76 33-74 34-60 27-50z" fill="${TAUPE}"/><path d="M17-54C12-64 16-71 23-71 29-69 29-60 25-53z" fill="${PINK}"/>
  ${eye(46, -47, 4.5)}<ellipse cx="65" cy="-37" rx="3.5" ry="3" fill="${NOSE}"/><path d="M63-32Q60-28 55-29" stroke="#8d5a54" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M56-34 40-38M56-32 40-30" stroke="#fff" stroke-opacity=".8"/>${clothes('side', true, only)}${clothes('side', false, only)}`;
}
function curled(id) {
  return `<defs><clipPath id="${id}z"><path d="M-44-20C-44-42-20-50 2-48 28-47 44-34 44-18 44-4 26 0 0 0S-44-4-44-20z"/></clipPath></defs>
  <g clip-path="url(#${id}z)"><rect x="-46" y="-52" width="92" height="54" fill="${WHITE}"/><path d="M-46-54H-14Q-6-34-20-20-26-10-22 2H-46z" fill="${TAUPE}"/><ellipse cx="0" cy="-42" rx="7" ry="5" fill="${DARK}" opacity=".8"/><path d="M12-54H46V2H14Q4-20 12-54z" fill="${DARK}"/><ellipse cx="30" cy="-15" rx="21" ry="17" fill="${TAUPE}"/><ellipse cx="38" cy="-8" rx="11" ry="9" fill="#f0cabd"/></g>
  <path d="M12-25C5-36 10-46 19-45 28-43 28-32 22-25z" fill="${TAUPE}"/><path d="M14-28C10-36 13-41 19-41 24-39 24-33 21-28z" fill="${PINK}"/>
  <path d="M25-17q4 4 8 0" stroke="#2d2527" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="42" cy="-10" rx="3" ry="2.5" fill="${NOSE}"/><ellipse cx="22" cy="-2" rx="8" ry="3.5" fill="${PINK}"/>`;
}

// ---- things for the cage ----
// at: [floor, x]. The hamster goes in front of everything, except while using a thing: then it is between back and front.
// Both stand on (0,0). box is the shop picture's viewBox.
const KEYS8 = [0, 1, 2, 3, 4, 5, 6, 7];
const THINGS = [
  { id: 'wheel', name: 'Wheel', cost: 10, at: [0, 195], box: '-72 -140 144 144', doing: 'is running on the wheel',
    back: `<path d="M-34 4 0-68 34 4" stroke="#8a5a34" stroke-width="8" fill="none" stroke-linejoin="round"/><circle cy="-68" r="62" fill="#ffd34d" opacity=".28"/><g class="spin"><path d="M0-130V-6M-62-68H62M-44-112 44-24M44-112-44-24" stroke="#ffe9a6" stroke-width="3"/></g>`,
    front: `<circle cy="-68" r="62" fill="none" stroke="#ffd34d" stroke-width="7"/><circle cy="-68" r="6" fill="#ff8266"/>` },
  { id: 'ball', name: 'Ball', cost: 15, at: [0, 375], from: [0, 437], box: '-24 -41 48 48', doing: 'is playing with the ball',
    front: `<g class="roll" transform="translate(0 -17)"><g class="rollin"><circle r="17" fill="#ff8266"/><path d="M-17 0Q0 9 17 0M0-17Q-9 0 0 17" stroke="#fff" stroke-width="3" fill="none"/></g></g>` },
  { id: 'lights', name: 'Fairy lights', cost: 25, box: '0 -12 80 50', art: lights(80) },
  { id: 'level2', name: 'Second floor', cost: 40, box: '-50 -84 100 96', level: true, art: `<path d="M-44 0H44M-44-50H10" stroke="#d99a5b" stroke-width="9" stroke-linecap="round"/><path d="M20 0V-62M38 0V-62M20-12H38M20-26H38M20-40H38M20-54H38" stroke="#ffe0b0" stroke-width="4"/>` },
  { id: 'tunnel', name: 'Tunnel', cost: 30, need: 'level2', at: [1, 325], from: [1, 236], box: '-66 -74 132 82', doing: 'is in the tunnel',
    back: `<path d="M-58 0V-34Q-58-62-40-62H40Q58-62 58-34V0z" fill="#2f8a70"/>`,
    front: `<path fill-rule="evenodd" d="M-40 0V-34Q-40-64-20-64H34Q56-64 56-34V0zM0-32a14 14 0 1 0 28 0a14 14 0 1 0-28 0z" fill="#4cc19c"/><path d="M-20-64Q-2-60-2-34V0M12-64Q28-60 28-34V0" stroke="#35a583" stroke-width="5" fill="none"/><circle cx="14" cy="-32" r="15" fill="none" stroke="#8be0c5" stroke-width="4"/><path d="M-40 2V-34Q-40-64-20-64" stroke="#8be0c5" stroke-width="5" fill="none"/>` },
  { id: 'sand', name: 'Sand bath', cost: 35, need: 'level2', at: [1, 190], box: '-60 -50 120 60', doing: 'is rolling in the sand',
    back: `<ellipse cy="-14" rx="52" ry="9" fill="#c9a468"/>`,
    front: `<path d="M-54-15Q0 2 54-15L46 2H-46z" fill="#7bb8e8"/><path d="M-49-17Q-20-24 0-17T49-17Q20-4 0-5T-49-17z" fill="#ecd29b"/>` },
  { id: 'level3', name: 'Third floor', cost: 80, need: 'level2', box: '-50 -120 100 132', level: true, art: `<path d="M-44 0H44M-44-50H10M-10-100H44" stroke="#d99a5b" stroke-width="9" stroke-linecap="round"/><path d="M20 0V-62M38 0V-62M20-12H38M20-26H38M20-40H38M20-54H38M-38-50V-112M-20-50V-112M-38-62H-20M-38-76H-20M-38-90H-20M-38-104H-20" stroke="#ffe0b0" stroke-width="4"/>` },
  { id: 'hammock', name: 'Hammock', cost: 45, need: 'level3', at: [2, 268], box: '-66 -104 132 108', doing: 'is having a nap in the hammock',
    back: `<path d="M-58 2V-90M58 2V-90" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/><g class="sway"><path d="M-56-82Q-40-54-36-46M56-82Q40-54 36-46" stroke="#ffe0b0" stroke-width="3" fill="none"/></g>`,
    front: `<g class="sway"><path d="M-56-82Q-50-20 0-18 50-20 56-82 42-40 0-38-42-40-56-82z" fill="#e0679a"/><path d="M-47-52Q-30-26 0-25 30-26 47-52" stroke="#ffc2da" stroke-width="4" fill="none" stroke-dasharray="8 7"/></g>` },
  { id: 'piano', name: 'Tiny piano', cost: 60, need: 'level3', at: [2, 140], box: '-50 -84 100 90', doing: 'is practising the piano',
    back: '', front: `<path d="M-44 0V-34H44V0H34V-16H-34V0z" fill="#7a3f2b"/><rect x="-44" y="-40" width="88" height="9" rx="2" fill="#93503a"/>${KEYS8.map(i => `<rect class="key" x="${-40 + i * 10}" y="-38" width="9" height="10" rx="1" fill="#fff"/>`).join('')}${[0, 1, 3, 4, 5].map(i => `<rect x="${-34 + i * 10}" y="-38" width="5" height="5" fill="#222"/>`).join('')}<g class="notes"></g>` },
  { id: 'castle', name: 'Castle', cost: 90, need: 'level3', at: [2, 405], box: '-62 -140 124 146', doing: 'is on top of the castle',
    back: `<path d="M-34 0V-96H-20V-84H-7V-96H7V-84H20V-96H34V0z" fill="#8f86c9"/>`,
    front: `<path d="M-34 0V-70H34V0z" fill="#aaa2df"/><path d="M-34-70H34" stroke="#8f86c9" stroke-width="6"/><path d="M-15 0V-22A15 15 0 0 1 15-22V0z" fill="#4b4282"/><path d="M-58 0V-82H-34V0zM34 0V-82H58V0z" fill="#c0b9ee"/><path d="M-63-80-46-118-29-80zM29-80 46-118 63-80z" fill="#ff8266"/><path d="M-46-118v-14l13 5-13 5M46-118v-14l13 5-13 5" fill="#ffd34d" stroke="#ffd34d" stroke-width="2"/><path d="M-50-58h8v14h-8zM42-58h8v14h-8z" fill="#4b4282"/>` },
  { id: 'trampoline', name: 'Trampoline', cost: 50, need: 'level2', at: [1, 93], box: '-40 -50 80 60', doing: 'is bouncing on the trampoline',
    back: `<path d="M-22-14V0M22-14V0" stroke="#33414f" stroke-width="4"/><ellipse cy="-16" rx="33" ry="6" fill="#33414f"/>`,
    front: `<path d="M-33-16A33 6 0 0 0 33-16" stroke="#ff8266" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-30-14-34 1M30-14 34 1" stroke="#33414f" stroke-width="4" stroke-linecap="round"/>` },
  // the garden
  { id: 'garden', name: 'Garden', cost: 150, in: 'garden', place: true, box: '0 -110 130 130', art: `<path d="M0-110H130V20H0z" fill="#8ccbe8"/><circle cx="100" cy="-80" r="15" fill="#ffd34d"/><path d="M0-20Q40-60 80-28 105-45 130-25V20H0z" fill="#a5cf7a"/><path d="M0 0H130V20H0z" fill="#74b85c"/>` },
  { id: 'pool', name: 'Paddling pool', cost: 70, in: 'garden', need: 'garden', at: [0, 80], box: '-62 -66 124 76', doing: 'is splashing in the pool',
    back: `<ellipse cy="-22" rx="54" ry="9" fill="#57b8e6"/>`,
    front: `<path d="M-55-22Q0-4 55-22L50 0Q0 8-50 0z" fill="#ff8266"/><path d="M-53-13Q0 5 53-13" stroke="#ffd34d" stroke-width="6" fill="none"/>` },
  { id: 'swing', name: 'Swing', cost: 90, in: 'garden', need: 'garden', at: [0, 265], box: '-66 -132 132 138', doing: 'is on the swing',
    back: `<path d="M-52 2-38-126M52 2 38-126M-44-126H44" stroke="#c0463c" stroke-width="7" stroke-linecap="round" fill="none"/><g class="sway"><path d="M-26-124V-14M26-124V-14" stroke="#ffe0b0" stroke-width="3"/><rect x="-31" y="-16" width="62" height="6" rx="3" fill="#8a5a34"/></g>` },
  { id: 'tent', name: 'Tent', cost: 110, in: 'garden', need: 'garden', at: [0, 374], box: '-56 -88 112 94', doing: 'is camping',
    back: `<path d="M-46 0 0-76 46 0z" fill="#7a4a12"/>`,
    front: `<path d="M-50 0 0-80-26 0zM50 0 0-80 26 0z" fill="#ffb13d"/><path d="M-26 0 0-80-14-22zM26 0 0-80 14-22z" fill="#e88f1c"/><path d="M0-80V-88" stroke="#8a5a34" stroke-width="4"/>` },
  { id: 'treehouse', name: 'Tree house', cost: 180, in: 'garden', need: 'garden', place: true, box: '-56 -112 112 118', art: `<path d="M-12 4-8-60H10L16 4z" fill="#8a5a34"/><g fill="#4f9f57"><circle cx="-26" cy="-72" r="24"/><circle cx="26" cy="-72" r="24"/><circle cy="-88" r="24"/></g><path d="M-40-52H40" stroke="#d99a5b" stroke-width="8"/><path d="M-22-54V-76H22V-54z" fill="#d99a5b"/><path d="M-28-74 0-94 28-74z" fill="#b5503a"/>` },
  { id: 'scope', name: 'Telescope', cost: 120, in: 'garden', need: 'treehouse', at: [1, 128], from: [1, 72], box: '-38 -84 82 92', doing: 'is looking for stars',
    front: `<path d="M2-46-16 2M2-46 20 2M2-46V2" stroke="#8a5a34" stroke-width="4" stroke-linecap="round"/><path d="M-22-38-16-28 36-62 28-76z" fill="#5a4bb0"/><path d="M26-78 38-60 43-63 31-81z" fill="#ffd34d"/><path d="M-27-35-22-26-15-30-20-39z" fill="#33414f"/>` },
  { id: 'drums', name: 'Drum kit', cost: 140, in: 'garden', need: 'treehouse', at: [1, 240], box: '-56 -74 112 80', doing: 'is playing the drums',
    back: `<path d="M-44 0V-58M44 0V-58" stroke="#c9d3d8" stroke-width="3"/>`,
    front: `<rect x="-42" y="-40" width="26" height="18" rx="3" fill="#e8434f"/><rect x="16" y="-40" width="26" height="18" rx="3" fill="#e8434f"/><ellipse cx="-29" cy="-40" rx="13" ry="4" fill="#fff"/><ellipse cx="29" cy="-40" rx="13" ry="4" fill="#fff"/><path d="M-36-22-40 0M-22-22-20 0M22-22 20 0M36-22 40 0" stroke="#c9d3d8" stroke-width="3"/><circle cy="-19" r="20" fill="#c93a45"/><circle cy="-19" r="15" fill="#fff"/><path d="m0-29 3 7 7 .5-5.5 4.5 2 7L0-14l-6.5 4 2-7-5.5-4.5 7-.5z" fill="#ffd34d"/><ellipse cx="-44" cy="-58" rx="14" ry="3" fill="#ffd34d"/><ellipse cx="44" cy="-58" rx="14" ry="3" fill="#ffd34d"/>` },
  { id: 'balloon', name: 'Hot-air balloon', cost: 300, in: 'garden', need: 'treehouse', at: [1, 362], box: '-60 -162 120 168', doing: 'is going up in the balloon',
    back: `<g class="lift"><path d="M-17-26-30-84M17-26 30-84" stroke="#ffe0b0" stroke-width="2.5"/><path d="M0-156C34-156 48-134 46-114 44-96 26-88 18-76H-18C-26-88-44-96-46-114-48-134-34-156 0-156z" fill="#ff8266"/><path d="M0-156C16-146 20-112 7-76H-7C-20-112-16-146 0-156z" fill="#ffd34d"/><path d="M0-156C-30-150-42-112-18-76H-13C-30-112-22-146 0-156zM0-156C30-150 42-112 18-76H13C30-112 22-146 0-156z" fill="#5a4bb0"/></g>`,
    front: `<g class="lift"><path d="M-20-28H20L16 0H-16z" fill="#c98a4b"/><path d="M-20-28H20M-18-14H18" stroke="#8a5a34" stroke-width="4" stroke-linecap="round"/><path d="M-7-26 -6 0M7-26 6 0" stroke="#8a5a34" stroke-width="2"/></g>` },
  // one wall and one bedding at a time
  { id: 'pinkbed', name: 'Pink bedding', cost: 30, look: 'bed', cols: ['#f4b3cb', '#d987a9'], box: '0 -14 60 46' },
  { id: 'mintbed', name: 'Mint bedding', cost: 30, look: 'bed', cols: ['#a6dfc8', '#6cb798'], box: '0 -14 60 46' },
  { id: 'sunset', name: 'Sunset wall', cost: 80, look: 'wall', box: '0 -200 200 200', draw: top => `<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b4a8c"/><stop offset=".55" stop-color="#c9607f"/><stop offset="1" stop-color="#f09a5b"/></linearGradient></defs><rect y="${top}" width="480" height="${40 - top}" fill="url(#dusk)"/><circle cx="110" cy="-96" r="34" fill="#ffd98a" opacity=".8"/>${scatter(5, top, (x, y) => `<path d="M${x} ${y}h60a10 10 0 0 0-14-12 16 16 0 0 0-30-2A11 11 0 0 0 ${x} ${y}z" fill="#fff" opacity=".22"/>`)}` },
  { id: 'night', name: 'Night sky wall', cost: 80, look: 'wall', box: '0 -200 200 200', draw: top => `<rect y="${top}" width="480" height="${40 - top}" fill="#2a3468"/><circle cx="106" cy="-128" r="20" fill="#fff3c4"/><circle cx="115" cy="-134" r="17" fill="#2a3468"/>${scatter(Math.round(-top / 7), top, (x, y, i) => `<circle cx="${x}" cy="${y}" r="${1.2 + i % 3 * .7}" fill="#ffe9a6"/>`)}` },
  { id: 'sea', name: 'Under the sea wall', cost: 120, look: 'wall', box: '0 -200 200 200', draw: top => `<rect y="${top}" width="480" height="${40 - top}" fill="#1f7595"/>${[30, 125, 285, 410].map((x, i) => `<path d="M${x} 10q-14-24 0-46t0-46M${x + 14} 10q12-20 0-38t0-34" stroke="#2f9a86" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}${scatter(Math.round(-top / 14), top, (x, y, i) => `<circle cx="${x}" cy="${y}" r="${3 + i % 4 * 1.5}" fill="none" stroke="#9fdcee" stroke-width="1.5" opacity=".7"/>`)}${scatter(Math.round(-top / 70), top + 20, (x, y, i) => `<path d="M${x} ${y}q12-11 26 0l9-7v14l-9-7q-14 11-26 0z" fill="${['#ffb13d', '#ff8fa8', '#ffe27a'][i % 3]}"/>`)}` },
  // outfits
  { id: 'bow', name: 'Bow tie', cost: 20, wear: true, box: '-44 -108 88 84' },
  { id: 'flower', name: 'Flower', cost: 25, wear: true, box: '-44 -116 88 92' },
  { id: 'party', name: 'Party hat', cost: 30, wear: true, box: '-44 -144 88 120' },
  { id: 'scarf', name: 'Scarf', cost: 35, wear: true, box: '-44 -108 88 104' },
  { id: 'shades', name: 'Sunglasses', cost: 45, wear: true, box: '-44 -116 88 88' },
  { id: 'hat', name: 'Wizard hat', cost: 50, wear: true, box: '-44 -144 88 120' },
  { id: 'phones', name: 'Headphones', cost: 60, wear: true, box: '-44 -116 88 88' },
  { id: 'medal', name: 'Gold medal', cost: 80, wear: true, box: '-44 -108 88 104' },
  { id: 'crown', name: 'Crown', cost: 120, wear: true, box: '-44 -130 88 106' },
  { id: 'blueberry', name: 'Blueberries', cost: 2, treat: true, box: '-16 -16 32 32', art: `<g fill="#4a5fb5"><circle cx="-6" cy="4" r="7"/><circle cx="7" cy="5" r="7"/><circle cy="-6" r="7"/></g><path d="m0-9 1 2 2 .3-1.5 1.4.4 2L0-4.300l-1.9 1 .4-2L-3-6.700l2-.3z" fill="#2e3c80"/>` },
  { id: 'carrot', name: 'Carrot', cost: 3, treat: true, box: '-16 -16 32 32', art: `<path d="M-1 15Q-10-2-5-6 0-9 6-6 10-2 1 15z" fill="#f58a2e"/><path d="M-5 0h5M1 5h4" stroke="#d06a14" stroke-width="1.5"/><path d="M0-7Q-8-10-7-15-1-14 0-8 1-16 6-15 7-9 0-7z" fill="#4da35a"/>` },
  { id: 'seeds', name: 'Sunflower seeds', cost: 2, treat: true, box: '-16 -16 32 32', art: `<g fill="#4a4245" stroke="#f3eee6" stroke-width="1.5"><path d="M0-11Q7 0 0 10-7 0 0-11z"/><path d="M0-11Q7 0 0 10-7 0 0-11z" transform="translate(-9 3) rotate(-28)"/><path d="M0-11Q7 0 0 10-7 0 0-11z" transform="translate(9 3) rotate(28)"/></g>` },
  { id: 'cucumber', name: 'Cucumber', cost: 3, treat: true, box: '-16 -16 32 32', art: `<circle r="13" fill="#3f8f4d"/><circle r="10.5" fill="#cdeab0"/><g fill="#f5fbe6"><ellipse cy="-5" rx="1.5" ry="3"/><ellipse cy="5" rx="1.5" ry="3"/><ellipse cx="-5" rx="3" ry="1.5"/><ellipse cx="5" rx="3" ry="1.5"/></g>` },
  { id: 'broccoli', name: 'Broccoli', cost: 4, treat: true, box: '-16 -16 32 32', art: `<path d="M-4 0H4L3 13H-3z" fill="#a9d184"/><g fill="#3f9a55"><circle cx="-7" cy="-2" r="6"/><circle cx="7" cy="-2" r="6"/><circle cy="-7" r="7.5"/></g>` },
  { id: 'strawberry', name: 'Strawberry', cost: 5, treat: true, box: '-16 -16 32 32', art: `<path d="M0 13C-9 8-13-1-10-7-5-11 5-11 10-7 13-1 9 8 0 13z" fill="#e8434f"/><path d="M-9-8 0-4 9-8 3-10 0-15-3-10z" fill="#4da35a"/><g fill="#ffe08a"><circle cx="-5" cy="0" r="1"/><circle cx="4" cy="1" r="1"/><circle cx="0" cy="6" r="1"/></g>` },
  { id: 'cheese', name: 'Cheese', cost: 6, treat: true, box: '-16 -16 32 32', art: `<path d="M-14 0 10-10Q14-6 14 0z" fill="#ffe27a"/><path d="M-14 0H14V10H-14z" fill="#ffd34d"/><g fill="#e5a92c"><circle cx="-6" cy="5" r="2.5"/><circle cx="6" cy="4" r="3"/></g>` },
  { id: 'cake', name: 'Seed cake', cost: 12, treat: true, box: '-16 -16 32 32', art: `<path d="M-11-1H11L8 13H-8z" fill="#c98a4b"/><path d="M-13 0Q-13-9-4-9 0-15 5-9 13-9 13 0z" fill="#ffc2da"/><path d="M-6-4l2 2M1-6l2 2M6-3l2 2" stroke="#4a4245" stroke-width="2" stroke-linecap="round"/><circle cy="-13" r="2.5" fill="#e8434f"/>` }
];
// Spreads n small drawings over the wall, the same way every time
function scatter(n, top, f) { let a = ''; for (let i = 0; i < n; i++) a += f(8 + i * 139 % 440, Math.round(top + 14 + i * 97 % (-top - 20)), i); return a; }
const thing = id => THINGS.find(t => t.id === id);
// What a merge of two devices needs to know
const petRules = { WELCOME, PLAN_BONUS, costOf: id => (thing(id) || { cost: 0 }).cost };
function lights(w) {
  const cols = ['#ffd34d', '#ff8266', '#8be0c5', '#ffc2da']; let d = 'M0 0', b = '';
  for (let x = 0, i = 0; x < w; x += 40, i++) { d += `Q${x + 20} 26 ${x + 40} 0`; b += `<circle class="bulb b${i % 2}" cx="${x + 20}" cy="18" r="6" fill="${cols[i % 4]}"/>`; }
  return `<path d="${d}" stroke="#274b5c" stroke-width="2" fill="none"/>${b}`;
}
const HOUSE = { back: `<path d="M-46 0V-50H46V0z" fill="#8a5a34"/>`, front: `<path d="M-46 0V-50H46V0H28V-16A28 24 0 0 0-28-16V0z" fill="#d99a5b"/><path d="M-56-46 0-86 56-46z" fill="#b5503a"/><path d="M-46-46H46" stroke="#8a3a29" stroke-width="4"/>` };
const BOWL = `<path d="M-24-14H24L18 2H-18z" fill="#ff8266"/><ellipse cy="-14" rx="24" ry="5" fill="#d8532f"/><g class="food"></g>`;

// ---- the cage ----
const FH = 170, LADDER = [445, 35], SIZE = .8;
// Two places, one at a time. The garden is bought like anything else.
const AREAS = {
  cage: { floors: () => 1 + has('level2') + has('level3'), house: [0, 68], bowl: [0, 300], drink: [0, 319] },
  garden: { floors: () => 1 + has('treehouse'), bowl: [0, 168] }
};
let area = 'cage';
const home = t => t.in || 'cage';
const slotOf = id => WEAR[id] ? WEAR[id].slot : (thing(id) || {}).look;
// What is in use in a slot: the last one put on, if a merge left two
const inUse = slot => pet().wear.filter(id => slotOf(id) === slot).pop();
const floorY = f => -f * FH;
let h = { x: 130, y: 0, dir: 1, pose: 'up', rot: 0, size: SIZE, floor: 0 }, wish = null, food = null, living = 0, el = {};
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function bedding(y, x0, x1, deep, [fill, line] = ['#edc98a', '#d3a762']) {
  let d = `M${x0} ${y + deep}V${y}`; for (let x = x0, i = 0; x < x1; x += 14, i++) d += `Q${x + 7} ${y - 4 - (i * 7 % 5)} ${Math.min(x + 14, x1)} ${y - (i % 3)}`;
  let c = ''; for (let x = x0 + 8, i = 0; x < x1 - 10; x += 17, i++) c += `M${x} ${y + 3 + i * 5 % Math.max(5, deep - 6)}q5-4 9 1`;
  return `<path d="${d}V${y + deep}z" fill="${fill}"/><path d="${c}" stroke="${line}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
}
// The garden's sky and hills, and the tree once there is a house in it
function outdoors(top, n) {
  return `<rect y="${top - 4}" width="480" height="${-top + 40}" fill="#8ccbe8"/><circle cx="56" cy="${top + 44}" r="22" fill="#ffd34d"/>
    ${[[130, 30], [330, 52]].map(([x, y]) => `<path d="M${x} ${top + y}h70a12 12 0 0 0-16-14 19 19 0 0 0-36-3A13 13 0 0 0 ${x} ${top + y}z" fill="#fff" opacity=".85"/>`).join('')}
    <path d="M0-34Q90-92 190-46 300-100 480-40V10H0z" fill="#a5cf7a"/><path d="M0-22H480M0-38H480" stroke="#f2e4c4" stroke-width="5"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${8 + i * 31} 4v-50l5-7 5 7V4z" fill="#f2e4c4"/>`).join('')}
    ${n > 1 ? `<path d="M128 10Q146-60 140-228H198Q190-60 206 10z" fill="#8a5a34"/><g fill="#5fae63"><circle cx="90" cy="-262" r="62"/><circle cx="190" cy="-292" r="70"/><circle cx="300" cy="-284" r="72"/><circle cx="392" cy="-254" r="58"/><path d="M60-205H420V-280H60z"/></g><g fill="#519c57"><circle cx="140" cy="-240" r="26"/><circle cx="330" cy="-262" r="30"/><circle cx="236" cy="-316" r="22"/></g>` : ''}`;
}
function drawCage() {
  const A = AREAS[area], garden = area === 'garden', bed = garden ? ['#74b85c', '#559a44'] : (thing(inUse('bed')) || {}).cols, wall = thing(inUse('wall')), n = A.floors(), top = -(n * FH) - 10, put = (id, [f, x], art, front) => art ? `<g class="t-${id}"${front ? ` data-front="${id}"` : ''} data-send="${id}" transform="translate(${x} ${floorY(f)})">${art}</g>` : '';
  const mine = THINGS.filter(t => t.at && home(t) === area && out(t.id));
  let bars = '', shelves = '', ladders = '';
  for (let x = 20; x < 480; x += 22) bars += `M${x} ${top}V-4`;
  for (let f = 1; f < n; f++) {
    const g = LADDER[f - 1], y = floorY(f);
    [[6, g - 27], [g + 27, 474]].forEach(([a, b]) => { if (b - a > 12) shelves += `<rect x="${a}" y="${y}" width="${b - a}" height="10" rx="3" fill="#d99a5b"/>` + (garden ? '' : bedding(y, a + 2, b - 2, 4, bed)); });
    let rungs = ''; for (let r = y + 14; r < y + FH; r += 20) rungs += `M${g - 15} ${r}H${g + 15}`;
    ladders += `<path d="M${g - 15} ${y - 26}V${y + FH}M${g + 15} ${y - 26}V${y + FH}${rungs}" stroke="#ffe0b0" stroke-width="5" stroke-linecap="round"/>`;
  }
  $('cageArt').innerHTML = `<svg viewBox="0 ${top - 10} 480 ${-top + 46}" role="img" aria-label="${esc(petName())} in a ${area} with ${n} ${n === 1 ? 'floor' : 'floors'}">
    <defs><clipPath id="tub"><rect x="4" y="${top - 4}" width="472" height="${-top + 36}" rx="20"/></clipPath></defs><g clip-path="url(#tub)">${garden ? outdoors(top, n) : `${wall ? wall.draw(top - 6) : `<rect y="${top - 4}" width="480" height="${-top + 36}" fill="#47799e"/>`}<path d="${bars}" stroke="#fff" stroke-opacity="${wall ? .12 : .22}" stroke-width="2"/>`}${!garden && out('lights') ? `<g transform="translate(0 ${top + 4})">${lights(480)}</g>` : ''}
    ${shelves}${ladders}
    ${garden ? '' : `<g transform="translate(338 -112)"><rect x="-13" y="-36" width="26" height="62" rx="8" fill="#bfe4f5"/><rect x="-13" y="-10" width="26" height="36" rx="8" fill="#7cc4e8"/><rect x="-14" y="22" width="28" height="9" rx="3" fill="#ff8266"/><path d="M0 30v10l7 9" stroke="#dde6ea" stroke-width="5" fill="none"/></g>`}
    ${put('house', A.house || [0, 0], garden ? '' : HOUSE.back)}${mine.map(t => put(t.id, t.at, t.back)).join('')}
    <g id="ham" data-send="pat"><g class="p-up">${upright('h')}</g><g class="p-side">${side('h')}</g><g class="p-zz">${curled('h')}</g></g>
    ${put('house', A.house || [0, 0], garden ? '' : HOUSE.front, 1)}${put('bowl', A.bowl, BOWL, 1)}${mine.map(t => put(t.id, t.at, t.front, 1)).join('')}
    <g id="before"></g>${bedding(0, 4, 476, 32, bed)}</g><g id="fx" aria-hidden="true"></g><rect x="4" y="${top - 4}" width="472" height="${-top + 36}" rx="20" fill="none" stroke="#0a3541" stroke-width="6"/></svg>`;
  const root = $('cageArt').firstChild, all = s => [...root.querySelectorAll(s)];
  el = { root, bed: (bed || ['#edc98a'])[0], all, ham: root.querySelector('#ham'), poses: { up: root.querySelector('.p-up'), side: root.querySelector('.p-side'), zz: root.querySelector('.p-zz') }, la: all('.leg.a'), lb: all('.leg.b'), fx: root.querySelector('#fx'), before: root.querySelector('#before') };
  layer(using);
  dress($('ham')); fillBowl(); paintHam();
}
const dress = g => Object.keys(WEAR).forEach(w => g.querySelectorAll('.w-' + w).forEach(x => { x.style.display = inUse(WEAR[w].slot) === w ? '' : 'none'; }));
const fillBowl = () => { const f = el.root.querySelector('.food'); f.innerHTML = food ? `<g transform="translate(0 -20)">${thing(food).art}</g>` : ''; };
function paintHam() {
  el.ham.setAttribute('transform', `translate(${h.x} ${h.y}) scale(${h.dir * h.size} ${h.size}) rotate(${h.rot})`);
  for (const k in el.poses) el.poses[k].style.display = h.pose === k ? '' : 'none';
}
// What the hamster is using. It sits behind that thing's front, and in front of everything else.
let using = '';
function layer(id) {
  using = id; const front = id && el.root.querySelector(`[data-front="${id}"]`);
  el.before.append(el.ham, ...(front ? [front] : []));
}
// Fades out and in again on the other side, so stepping into or out of something doesn't jump
async function step(id, place) {
  const show = v => { el.ham.style.opacity = v; };
  await during(160, p => show(1 - p), { cut: false, still: 0 });
  layer(id); place && place(); paintHam();
  await during(160, p => show(p), { cut: false, still: 0 });
  show('');
}
const stride = a => { el.la.forEach(l => l.setAttribute('transform', `rotate(${a})`)); el.lb.forEach(l => l.setAttribute('transform', `rotate(${-a})`)); };
function float(text, x, y) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.textContent = text; t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('class', 'float'); el.fx.append(t); setTimeout(() => t.remove(), 1900);
}
// Runs fn(progress, seconds) for a while. Ends early when somebody asks for something else; throws when the cage is left.
const LEFT = {};
function during(ms, fn, { cut = true, still = ms } = {}) {
  const me = living, t0 = performance.now(), quiet = calm(), total = quiet ? still : ms;
  return new Promise((ok, no) => {
    if (quiet) fn(1, 0), paintHam();
    (function step() {
      if (me !== living) return no(LEFT);
      const t = performance.now() - t0, p = Math.min(1, t / (total || 1));
      if (!quiet) { fn(p, t / 1000); paintHam(); }
      p >= 1 || (cut && wish) ? ok() : requestAnimationFrame(step);
    })();
  });
}
const say = t => { $('petSay').textContent = `${petName()} ${t}.`; };
async function walk(x, pace = 9) {
  const from = h.x, far = Math.abs(x - from); if (far < 2) return;
  Object.assign(h, { pose: 'side', dir: x > from ? 1 : -1, rot: 0, size: SIZE, y: floorY(h.floor) });
  await during(far * pace, (p, t) => { h.x = from + (x - from) * p; h.y = floorY(h.floor) - Math.abs(Math.sin(t * 99 / pace)) * 1.5; stride(Math.sin(t * 99 / pace) * 28); }, { still: 0 });
  stride(0); h.y = floorY(h.floor);
}
async function goTo([f, x]) {
  while (h.floor !== f) {
    const up = f > h.floor, lad = LADDER[up ? h.floor : h.floor - 1]; await walk(lad); if (wish) return false;
    const a = floorY(h.floor), b = floorY(h.floor + (up ? 1 : -1)), c = a - (up ? 46 : 25), e = b - (up ? 20 : 55);   // the whole body stays above the floor it leaves or reaches
    const right = lad > 240;   // back towards the middle of the cage, so a hat stays in view
    Object.assign(h, { pose: 'side', dir: up === right ? 1 : -1, rot: up ? -90 : 90 });
    await during(1700, (p, t) => { h.x = lad + (right ? 22 : -22); h.y = c + (e - c) * p; stride(Math.sin(t * 13) * 24); }, { cut: false, still: 0 });
    h.floor += up ? 1 : -1; Object.assign(h, { rot: 0, x: lad, y: b }); stride(0); if (wish) return false;
  }
  await walk(x); return !wish;
}
const cheeks = s => el.all('.p-up .cheeks').forEach(c => { c.style.transform = `scale(${s})`; });
const hands = (y, r = 0) => el.all('.p-up .paws').forEach(c => c.setAttribute('transform', `translate(0 ${y}) rotate(${r} 0 -40)`));
const shut = on => el.all('.eye').forEach(e => { e.style.transform = on ? 'scaleY(.12)' : ''; });
const turn = (q, a, x = 0, y = 0) => el.all(q).forEach(e => e.setAttribute('transform', `rotate(${a} ${x} ${y})`));
const stand = () => Object.assign(h, { pose: 'up', rot: 0, size: SIZE, dir: 1, y: floorY(h.floor) });
async function nap(ms, sway, size = SIZE) {
  h.pose = 'zz'; h.dir = 1; let last = -2;
  await during(ms, (p, t) => { h.size = size * (1 + Math.sin(t * 2) * .012); sway && sway(t); if (t - last > 1.6) { last = t; float('z', h.x + 26, h.y - 44); } });
  h.size = size;
}
const TUNES = [[60, 64, 67, 72, 67, 64, 60], [67, 65, 64, 62, 60], [60, 62, 64, 65, 67, 67, 72], [72, 67, 69, 67, 64, 60]];
// What happens at each place. Every one leaves the hamster standing on a floor again.
const ACTS = {
  async house() { await step('house', () => { h.pose = 'zz'; h.dir = 1; h.size = .6; h.x = 65; h.y -= 2; }); await nap(9000, null, .6); await step('', stand); },
  async wheel() {
    await step('wheel', () => Object.assign(h, { pose: 'side', dir: 1, size: .68, y: -11 }));
    await during(8000, (p, t) => { stride(Math.sin(t * 20) * 32); h.y = -11 - Math.abs(Math.sin(t * 20)) * 2; turn('.t-wheel .spin', t * 260, 0, -68); }); stride(0); await step('', stand);
  },
  async ball() {
    const put = (x, r) => { el.all('.t-ball .roll').forEach(e => e.setAttribute('transform', `translate(${x} -17)`)); turn('.t-ball .rollin', r); };
    h.pose = 'side'; h.dir = -1;
    await during(6400, (p, t) => { const x = (Math.cos(t * Math.PI / 1.6) - 1) * 26; h.x = 437 + x; put(x, x * 3.4); stride(Math.sin(t * 12) * 26); });
    h.x = 437;
    stride(0); put(0, 0);
  },
  async tunnel() {
    layer('tunnel'); h.dir = 1;
    await walk(325);
    if (!wish) { await step('tunnel', () => { h.pose = 'up'; h.size = .46; h.x = 339; h.y = floorY(1) + 1; el.ham.classList.add('bare'); }); await during(3500, (p, t) => shut(t % 1.7 > 1.55)); shut(false); await step('tunnel', () => { el.ham.classList.remove('bare'); stand(); h.pose = 'side'; }); }
    wish || await walk(408); await step('', stand);
  },
  async sand() {
    // On its back, wriggling, with any outfit off for the bath
    Object.assign(h, { pose: 'side', dir: 1 }); let last = 0; const y = floorY(1) - 14;
    await step('sand', () => { el.ham.classList.add('bare'); h.rot = 180; h.x = 190; h.y = y - 46; });
    await during(5200, (p, t) => { h.rot = 180 + Math.sin(t * 5) * 16; const a = h.rot * Math.PI / 180; h.x = 190 + Math.sin(t * 2.5) * 10 - Math.sin(a) * 24; h.y = y - 22 + Math.cos(a) * 24; stride(Math.sin(t * 16) * 30); if (t - last > .45) { last = t; float('•', 150 + Math.random() * 80, y - 14); } });
    stride(0); await step('', () => { el.ham.classList.remove('bare'); stand(); h.x = 190; });
  },
  async hammock() { await step('hammock', () => { h.pose = 'zz'; h.dir = 1; h.y -= 24; }); await nap(9000, t => { const a = Math.sin(t * 1.5) * 4; turn('.t-hammock .sway', a, 0, -84); h.rot = a; h.x = 268 - Math.sin(a * Math.PI / 180) * 60; }); turn('.t-hammock .sway', 0); await step('', () => { stand(); h.x = 268; }); },
  async piano(asked) {
    const y = h.y, tune = pick(TUNES); let i = -1;
    await step('piano', () => { h.pose = 'up'; h.y = y - 8; });
    if (asked) { audio(); hush(); tune.forEach((m, k) => piano(m + 12, AC.currentTime + .1 + k * .42, .5, .14)); }
    await during(tune.length * 420 + 900, (p, t) => { const k = Math.floor((t - .1) / .42); if (k > i && k >= 0 && k < tune.length) { i = k; float(k % 2 ? '♪' : '♫', 110 + k * 9, y - 92); } hands(6 + Math.abs(Math.sin(t * 7.5)) * 4, Math.sin(t * 7.5) * 10); });
    hands(0); await step('', stand);
  },
  async castle() { const y = h.y; await step('castle', () => { h.pose = 'up'; h.size = .74; }); await during(6000, (p, t) => { h.y = y - Math.min(1, t * 1.4) * 62; h.dir = Math.sin(t * 1.3) > 0 ? 1 : -1; shut(t % 2.3 > 2.15); }); shut(false); await during(500, p => { h.y = y - 62 * (1 - p); }, { cut: false, still: 0 }); await step('', stand); },
  async trampoline() {
    const y = h.y; await step('trampoline', () => { h.pose = 'up'; h.y = y - 15; });
    await during(6000, (p, t) => { const b = Math.abs(Math.sin(t * 3.6)); h.y = y - 15 - b * 30; hands(-b * 12); shut(b > .9); });
    hands(0); shut(false); await step('', stand);
  },
  async pool() {
    let last = 0; const x = h.x;
    await step('pool', () => { h.pose = 'up'; h.size = .7; h.y = 2; });
    await during(7000, (p, t) => { h.x = x + Math.sin(t * 1.1) * 18; h.y = 2 - Math.abs(Math.sin(t * 5)) * 4; hands(-8 - Math.abs(Math.sin(t * 5)) * 14); if (t - last > .4) { last = t; float('•', x - 45 + Math.random() * 90, -26); } });
    hands(0); await step('', () => { stand(); h.x = x; });
  },
  async swing() {
    await step('swing', () => { h.pose = 'up'; h.size = .6; h.y = -14; });
    await during(8000, (p, t) => { const a = Math.sin(t * 2.2) * 24 * Math.min(1, t / 2, (1 - p) * 4), q = a * Math.PI / 180; turn('.t-swing .sway', a, 0, -124); h.rot = a; h.x = 265 - Math.sin(q) * 108; h.y = -124 + Math.cos(q) * 108; });
    turn('.t-swing .sway', 0); await step('', () => { stand(); h.x = 265; });
  },
  async tent() { await step('tent', () => { h.pose = 'up'; h.size = .46; h.y = 0; }); await during(3000, (p, t) => shut(t % 1.7 > 1.55)); shut(false); wish || await nap(6000, null, .46); await step('', stand); },
  async scope() {
    let last = 0; h.pose = 'side'; h.dir = 1;
    await during(7000, (p, t) => { h.rot = -4 + Math.sin(t * 1.5) * 2; if (t - last > .9) { last = t; float('★', 176 + Math.random() * 20, floorY(1) - 74); } }); stand();
  },
  async drums(asked) {
    const y = h.y; let i = -1; await step('drums', () => { h.pose = 'up'; h.y = y - 12; });
    if (asked) { audio(); hush(); for (let k = 0; k < 16; k++) knock(k % 4 ? 'high' : 'low', AC.currentTime + .1 + k * .3, k % 4 ? .35 : .6); }
    await during(5000, (p, t) => { const k = Math.floor((t - .1) / .3); if (k > i && k < 16) { i = k; if (k % 2 === 0) float('♪', k % 4 ? 290 : 190, y - 66); } hands(4 - Math.abs(Math.sin(t * 10.47)) * 10, Math.sin(t * 10.47) * 12); });
    hands(0); await step('', stand);
  },
  async balloon() {
    const y = h.y, rise = v => { h.y = y - 10 - v; el.all('.t-balloon .lift').forEach(e => e.setAttribute('transform', `translate(0 ${-v})`)); };
    await step('balloon', () => { Object.assign(h, { pose: 'up', size: .42, y: y - 10 }); });
    await during(8000, (p, t) => { rise((1 - Math.cos(p * Math.PI * 4)) * 8); h.dir = t % 4 > 2 ? -1 : 1; shut(t % 2.3 > 2.15); });
    rise(0); shut(false); await step('', stand);
  },
  async bowl() {
    layer('bowl'); h.pose = 'up'; const bite = food && thing(food), held = el.root.querySelector('.held');
    if (bite) { held.innerHTML = `<g transform="translate(0 -45)">${bite.art}</g>`; const name = bite.name.toLowerCase(); food = null; fillBowl(); say(`is eating the ${name}`); }
    await during(bite ? 5200 : 2600, (p, t) => { if (!bite) { h.dir = Math.sin(t * 3) > 0 ? 1 : -1; return; } hands(-3 + Math.sin(t * 18)); cheeks(1 + .28 * p); held.firstChild.setAttribute('transform', `translate(0 ${-46 + Math.sin(t * 18)}) scale(${1 - p * .75})`); }, { cut: !bite });
    held.innerHTML = ''; hands(0); h.dir = 1;
    if (bite) { float('♥', h.x, -92); await during(900, () => {}); } cheeks(1); layer('');
  },
  // ordinary hamster business, anywhere there is room
  async sniff() {
    for (let i = 0; i < 3 && !wish; i++) {
      const from = h.x, lo = h.floor === 2 ? 95 : 45, hi = h.floor ? 385 : 430, far = (Math.random() < .5 ? -1 : 1) * 45, go = Math.min(hi, Math.max(lo, from + far));
      h.pose = 'side'; h.dir = go < from ? -1 : 1;
      await during(1900, (p, t) => { const q = Math.min(1, p * 1.5); h.x = from + (go - from) * q; h.rot = h.dir * (9 + Math.sin(t * 22) * 2.5); stride(q < 1 ? Math.sin(t * 9) * 18 : 0); });
    }
    h.rot = 0; stride(0);
  },
  async burrow() {
    const from = h.x, go = pick([130, 250, 350].filter(x => Math.abs(x - from) > 60)), y = 0; let last = 0;
    Object.assign(h, { pose: 'side', dir: go < from ? -1 : 1 });
    const dust = t => { if (t - last > .16) { last = t; float('•', h.x + h.dir * (10 - Math.random() * 50), -14 - Math.random() * 16); } };
    await during(2200, (p, t) => { h.rot = h.dir * (10 + p * 14); h.y = y + p * 10; stride(Math.sin(t * 26) * 34); dust(t); });
    const heap = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse'), lump = (x, k) => { heap.setAttribute('cx', x); heap.setAttribute('rx', 42 * k); heap.setAttribute('ry', 15 * k); };
    heap.setAttribute('cy', 5); heap.setAttribute('fill', el.bed); lump(h.x, 0); el.fx.append(heap);
    if (!wish) await during(800, p => { h.y = y + 10 + p * 62; lump(h.x, p); });
    if (!wish) { el.ham.style.opacity = 0; await during(2600, (p, t) => { h.x = from + (go - from) * p; lump(h.x, 1 + Math.sin(t * 14) * .08); }); el.ham.style.opacity = ''; }
    if (!wish) {   // a head comes up first, for a look round
      Object.assign(h, { pose: 'up', rot: 0, dir: 1 });
      await during(700, p => { h.y = y + 84 - p * 40; lump(h.x, 1); });
      await during(2400, (p, t) => { h.dir = t % 1.6 > .8 ? -1 : 1; shut(t % 1.5 > 1.35); });
      await during(500, p => { h.y = y + 44 * (1 - p); lump(h.x, 1 - p); });
    }
    heap.remove(); shut(false); stride(0); stand();
  },
  async nap() { await step('', () => { h.pose = 'zz'; h.dir = 1; }); await nap(8000); await step('', stand); },
  async stretch() {
    h.pose = 'side'; const d = h.dir;
    await during(1500, p => { h.rot = d * 13 * Math.sin(p * Math.PI); shut(p > .2 && p < .8); });
    await during(1300, p => { h.rot = -d * 9 * Math.sin(p * Math.PI); }); h.rot = 0; shut(false);
  },
  async listen() { h.pose = 'up'; await during(4200, (p, t) => { h.size = SIZE * (1 + .1 * Math.min(1, t * 3, (1 - p) * 6)); h.rot = Math.sin(t * 1.4) > .5 ? 5 : Math.sin(t * 1.4) < -.5 ? -5 : 0; shut(t % 2.1 > 1.95); }); shut(false); stand(); },
  async nibble() {
    h.pose = 'up'; const held = el.root.querySelector('.held'); held.innerHTML = `<g>${thing('seeds').art}</g>`;
    await during(5000, (p, t) => { hands(-3 + Math.sin(t * 20)); cheeks(1 + .34 * p); held.firstChild.setAttribute('transform', `translate(0 ${-46 + Math.sin(t * 20)}) scale(${.8 * (1 - p)})`); });
    held.innerHTML = ''; hands(0); await during(1400, (p, t) => { h.dir = t % 1.2 > .6 ? -1 : 1; }); cheeks(1); h.dir = 1;
  },
  async drink() {
    let last = 0; Object.assign(h, { pose: 'side', dir: 1 });
    await during(4600, (p, t) => { const q = Math.min(1, t * 2.5, (1 - p) * 9); h.rot = -35 * q + Math.sin(t * 16) * 1.5 * q; h.y = -6 * q; if (q === 1 && t - last > .9) { last = t; float('•', 338, -128); } });
    stand();
  },
  async dash() { const a = h.floor === 2 ? 95 : 50, b = h.floor ? 385 : 425; for (const x of [b, a, b, (a + b) / 2]) { if (wish) return; await walk(x, 3.2); } h.pose = 'up'; await during(900, () => {}); },
  async wash() { h.pose = 'up'; await during(3600, (p, t) => { hands(-20 + Math.sin(t * 11) * 6, Math.sin(t * 5.5) * 8); shut(true); }); hands(0); shut(false); },
  async look() { h.pose = 'up'; await during(3200, (p, t) => { h.dir = t % 2 > 1 ? -1 : 1; shut(t % 1.9 > 1.75); }); h.dir = 1; shut(false); },
  async pat() { h.pose = 'up'; const y = floorY(h.floor); float('♥', h.x, h.y - 88); await during(1300, (p, t) => { h.y = y - Math.abs(Math.sin(t * 7)) * 14 * (1 - p); shut(true); }); h.y = y; shut(false); }
};
const SAYS = { house: 'is asleep in the house', wash: 'is having a wash', look: 'is looking around', pat: 'likes that', bowl: 'is checking the bowl', sniff: 'is sniffing about', burrow: 'is burrowing', nap: 'is having a nap',
  stretch: 'is having a stretch', listen: 'heard something', nibble: 'found a seed to nibble', drink: 'is having a drink', dash: 'is having a mad five minutes' };
// What to do next: about half the time a toy, if any are out, and nothing from the last few turns
const IDLE = ['sniff', 'sniff', 'burrow', 'burrow', 'nibble', 'wash', 'look', 'listen', 'stretch', 'dash', 'nap', 'bowl'];
let now = '', recent = [];
function choose() {
  const fresh = a => { const b = a.filter(x => !recent.includes(x)); return b.length ? b : a; };
  const toys = fresh(THINGS.filter(t => t.at && home(t) === area && out(t.id)).map(t => t.id));
  const to = toys.length && Math.random() < .45 ? pick(toys) : pick(fresh(area === 'cage' ? [...IDLE, 'house', 'drink'] : IDLE));
  recent = [to, ...recent].slice(0, 4); return to;
}
async function live() {
  const me = ++living; now = ''; layer('');
  // Somewhere sensible to start, in case the cage was left halfway through something
  Object.assign(h, { rot: 0, size: SIZE, pose: 'up', dir: 1, y: floorY(h.floor), x: Math.min(440, Math.max(40, h.x)) });
  try {
    await during(600, () => {});
    while (me === living) {
      const asked = !!wish; let to = wish; wish = null;
      if (!to) to = food ? 'bowl' : choose();
      now = to;
      const t = thing(to), at = t ? t.from || t.at : to === 'burrow' && h.floor ? [0, 330] : AREAS[area][to];
      if (at) { say('is on the move'); if (!await goTo(at)) continue; }
      else if (!asked && to !== 'sniff' && Math.random() < .5) { say('is on the move'); await walk(pick([130, 250, 330])); if (wish) continue; }
      say(t ? t.doing : SAYS[to]);
      await ACTS[to](asked);
      Object.assign(h, { rot: 0, size: SIZE, y: floorY(h.floor) });
    }
  } catch (e) { if (e !== LEFT) throw e; }
}
const send = id => { const t = thing(id); if (t) moveTo(home(t)); wish = id; };
function moveTo(a) {
  if (a === area || !(a === 'cage' || has('garden'))) return;
  area = a; Object.assign(h, { floor: 0, x: 220 }); drawCage(); paintPlace(); live();
}

// ---- the cage page ----
const GROUPS = [['Treats', t => t.treat], ['Cage', t => home(t) === 'cage' && (t.at || t.level)], ['Garden', t => home(t) === 'garden'], ['Décor', t => t.look || t.id === 'lights'], ['Outfits', t => t.wear]];
let shelf = 'Cage';
function shopArt(t) {
  if (t.wear) return upright('s' + t.id, [t.id]);
  if (t.look === 'bed') return bedding(0, 0, 60, 32, t.cols);
  return t.draw ? t.draw(-200) : t.art || (t.back || '') + (t.front || '');
}
function shopRow(t) {
  const p = pet(), short = t.cost - p.stars, own = has(t.id), slot = slotOf(t.id);
  let act, off = false;
  if (own && slot) act = inUse(slot) === t.id ? (t.wear ? 'Take off' : 'Take out') : t.wear ? 'Wear' : 'Use';
  else if (own && t.place) act = 'Go there';
  else if (own && !t.level) act = !out(t.id) ? 'Put out' : t.at ? 'Go and play' : 'Put away';
  else if (own) { act = 'In the cage'; off = true; }
  else if (t.need && !has(t.need)) { act = `Needs the ${thing(t.need).name.toLowerCase()}`; off = true; }
  else if (short > 0) { act = `${short} more ${short === 1 ? 'star' : 'stars'}`; off = true; }
  else act = t.treat ? 'Give' : 'Get';
  return `<li><svg viewBox="${t.box}" aria-hidden="true">${shopArt(t)}</svg><span><b>${t.name}</b>${own ? (t.at && out(t.id) ? `<button class="link" data-away="${t.id}" aria-label="Put away: ${t.name}">Put away</button>` : '') : `<small>★ ${t.cost}</small>`}</span><button data-buy="${t.id}"${off ? ' disabled' : ''} aria-label="${t.name}: ${act}">${act}</button></li>`;
}
function paintShop() {
  const p = pet();
  $('shopStars').textContent = `★ ${p.stars} to spend`;
  $('shelves').innerHTML = GROUPS.map(([t]) => `<button data-shelf="${t}" aria-pressed="${t === shelf}">${t}</button>`).join('');
  $('shop').innerHTML = `<ul>${THINGS.filter(GROUPS.find(g => g[0] === shelf)[1]).sort((a, b) => a.treat ? a.cost - b.cost : 0).map(shopRow).join('')}</ul>`;
  paintStars();
}
function paintName(editing) {
  const p = pet();
  $('petTitle').textContent = `${p.name || 'Your hamster'}’s ${area}`;
  $('petName').innerHTML = p.name && !editing ? '<button class="link" id="rename">Change name</button>' : `<form id="nameForm"><label for="nameIn">What is your hamster called?</label><span><input id="nameIn" maxlength="14" autocomplete="off" value="${esc(p.name)}"><button class="big">Save</button></span></form>`;
  if (!editing) return;
  $('nameIn').focus();
}
function paintPlace() {
  $('places').innerHTML = has('garden') ? ['cage', 'garden'].map(a => `<button data-place="${a}" aria-pressed="${a === area}">${a === 'cage' ? 'Cage' : 'Garden'}</button>`).join('') : '';
  $('petTitle').textContent = `${pet().name || 'Your hamster'}’s ${area}`;
}
function putAway(id, away) {
  const p = pet(), t = thing(id);
  p.away = (p.away || []).filter(x => x !== id); if (away) p.away.push(id);
  moveTo(home(t)); drawCage();
  if (!away) { if (t.at) send(id); }
  else if (now === id) live();   // it was being used, so start afresh on the floor
}
function buy(id) {
  const t = thing(id), p = pet();
  const use = () => {   // puts it on, or takes it off, and clears anything else in the same slot
    const slot = slotOf(id), on = inUse(slot) === id;
    p.wear = p.wear.filter(w => slotOf(w) !== slot); if (!on) p.wear.push(id);
    if (t.wear) { dress($('ham')); send('pat'); } else { moveTo('cage'); drawCage(); }
  };
  if (has(id)) slotOf(id) ? use() : t.place ? moveTo('garden') : !out(id) || !t.at ? putAway(id, out(id)) : send(id);
  else {
    if (p.stars < t.cost || t.need && !has(t.need)) return;
    p.stars -= t.cost;
    if (t.treat) { food = id; fillBowl(); send('bowl'); }
    else { p.own.push(id); if (slotOf(id)) use(); else { moveTo(home(t)); drawCage(); paintPlace(); if (t.at) send(id); } }
  }
  save(); paintShop();
  const b = $('shop').querySelector(`[data-buy="${id}"]`); if (b && !b.disabled) b.focus({ preventScroll: true });
  $('cageArt').scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}
function showCage() {
  if (!$('cageArt')) {
    $('cage').innerHTML = `<h1 id="petTitle"></h1><div class="cageGrid"><div><div id="cageArt"></div><div id="places" class="chips"></div><p id="petSay" class="look"></p><div id="petName"></div></div>
      <div class="shopBox"><p id="shopStars" class="msg"></p><div id="shelves" class="chips" role="group" aria-label="What to look at"></div><div id="shop"></div></div></div>
      <details><summary>How to earn stars</summary><ul class="soft"><li>Finish a rhythm: 1, and 1 more for tapping on to the last bar</li><li>Find the barlines: 1</li><li>Every two shapes: 1</li><li>Every jump by ear: 1</li><li>Feel the beat: 1</li><li>Play a phrase to the end, however it went: 2, and 1 more for playing it again</li><li>Finish the whole daily plan: ${PLAN_BONUS} extra</li><li>Every two answers that are spot on: 1 extra</li><li>A phrase the piano hears as spot on: 1 extra</li></ul><p class="soft">Most stars are for trying, and a wrong answer never loses any. Each activity gives stars for up to twice its daily plan.</p></details>`;
    $('cageArt').onclick = e => { const g = e.target.closest('[data-send]'); if (g) send(g.dataset.send); };
    $('shop').onclick = e => { const a = e.target.closest('[data-away]'); if (a) { putAway(a.dataset.away, true); save(); paintShop(); $('shop').querySelector(`[data-buy="${a.dataset.away}"]`).focus({ preventScroll: true }); return; } const b = e.target.closest('[data-buy]'); if (b) buy(b.dataset.buy); };
    $('shelves').onclick = e => { const b = e.target.closest('[data-shelf]'); if (b) { shelf = b.dataset.shelf; paintShop(); $('shelves').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } };
    $('places').onclick = e => { const b = e.target.closest('[data-place]'); if (b) moveTo(b.dataset.place); };
    $('petName').onclick = e => { if (e.target.id === 'rename') paintName(true); };
    $('petName').onsubmit = e => { e.preventDefault(); const v = $('nameIn').value.trim(); if (!v) return; pet().name = v; save(); paintName(); send('pat'); };
  }
  if (!has('garden')) area = 'cage';
  drawCage(); paintShop(); paintName(); paintPlace(); live();
}
const leaveCage = () => { living++; };
return { earn, accuracyStars, planBonus, petRules, keptGoing, secondGo, paying, paintStars, paintPetCard, showCage, leaveCage };
})();
