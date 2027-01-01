// The hamster, its cage, and the stars that furnish it. Uses $, S, save, dayKey and PLAN from app.js, and piano() from music.js.
// Most stars are for trying: finishing and keeping going. A few are for accuracy, and a wrong answer never costs any. The hamster is never hungry, sad or lost.
// Only the functions named in the return at the foot are visible to app.js.
const { earn, accuracyStars, planBonus, petRules, keptGoing, paintStars, paintPetCard, showCage, leaveCage } = (() => {
const PAY = { tap: 1, hunt: 1, ear: 1, play: 3 };            // stars each time
const EVERY = { shapes: 2 };                 // one star for every so many
const PLAN_BONUS = 5, WELCOME = 10;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function pet() {
  const p = S.pet = S.pet || {};            // the same object every time, so changes made through it stick
  if (!p.own) Object.assign(p, { name: '', stars: WELCOME, own: [], wear: [] }, p);
  return p;
}
const petName = () => pet().name || 'Your hamster';
const has = id => pet().own.includes(id);
const levels = () => 1 + has('level2') + has('level3');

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
  $('petCard').innerHTML = `<svg viewBox="-44 -108 88 84" aria-hidden="true">${upright('c')}</svg><span><b>${p.name ? `Visit ${esc(p.name)}` : 'Someone is waiting to meet you'}</b><small>${p.stars} ${p.stars === 1 ? 'star' : 'stars'} to spend</small></span>`;
}

// ---- drawing the hamster ----
// Each pose stands on (0,0). Side pose faces right.
const TAUPE = '#a58d7d', TAN = '#c0a594', DARK = '#57504f', PINK = '#efb0a7', NOSE = '#dd7f79', WHITE = '#fffdf9';
const bow = (x, y, s = 1) => `<g class="w-bow" transform="translate(${x} ${y}) scale(${s})"><path d="M0 0-13-8V8zM0 0 13-8V8z" fill="#ff8266"/><circle r="4" fill="#d8532f"/></g>`;
const hat = (x, y, r = 0) => `<g class="w-hat" transform="translate(${x} ${y}) rotate(${r})"><path d="M-16 0Q-6-20 4-40 8-18 17 0z" fill="#5a4bb0"/><ellipse rx="25" ry="6" fill="#483b96"/><path d="M-15-4Q0 3 16-4L14-9Q0-3-13-9z" fill="#ffd34d"/><path d="m2-24 1.5 3.5 3.8.3-2.9 2.5.9 3.700L2-16l-3.3 2 .9-3.7-2.9-2.5 3.8-.300z" fill="#ffd34d"/></g>`;
const eye = (x, y, r) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#1d1a1c"/><circle cx="${x + r * .3}" cy="${y - r * .4}" r="${r * .33}" fill="#fff"/></g>`;
function upright(id) {
  return `<defs><clipPath id="${id}u"><path d="M0-66C24-66 35-42 35-24 35-7 22 0 0 0S-35-7-35-24C-35-42-24-66 0-66z"/></clipPath><clipPath id="${id}uh"><path d="M0-100c17 0 31 11 32 27 1 15-14 25-32 25s-33-10-32-25c1-16 15-27 32-27z"/></clipPath></defs>
  <ellipse cx="-15" cy="-2" rx="11" ry="5" fill="${PINK}"/><ellipse cx="15" cy="-2" rx="11" ry="5" fill="${PINK}"/>
  <g clip-path="url(#${id}u)"><rect x="-40" y="-70" width="80" height="72" fill="${WHITE}"/><path d="M-40-26Q-20-16-6-20 14-32 40-36V4H-40z" fill="${TAUPE}"/><path d="M16-4Q20-20 40-22V4H14z" fill="${DARK}" opacity=".75"/><ellipse cx="30" cy="-46" rx="5" ry="7" fill="${DARK}" opacity=".7"/><path d="M-40-72H40V-54Q16-36-2-38-20-40-40-56z" fill="${DARK}"/></g>
  <path d="M-29-85C-36-98-33-110-22-118-14-110-10-102-11-92z" fill="${TAUPE}"/><path d="M-26-88C-30-98-28-105-22-111-18-104-16-98-17-92z" fill="${PINK}"/>
  <path d="M12-93C12-108 24-114 32-108 40-101 36-87 26-82z" fill="${TAUPE}"/><path d="M17-93C18-103 25-107 30-103 34-98 32-91 26-87z" fill="${PINK}"/>
  <g clip-path="url(#${id}uh)"><rect x="-36" y="-102" width="72" height="56" fill="${TAUPE}"/><path d="M-15-104H17Q16-90 2-86-12-90-15-104z" fill="${DARK}"/><ellipse cx="0" cy="-64" rx="21" ry="16" fill="${TAN}"/><ellipse cx="0" cy="-62" rx="13" ry="11" fill="#f0cabd"/></g>
  <g class="cheeks"><ellipse cx="-22" cy="-62" rx="11" ry="10" fill="${TAN}"/><ellipse cx="22" cy="-62" rx="11" ry="10" fill="${TAN}"/></g>
  <path d="M-12-62-34-66M-12-59-33-57M12-62 34-66M12-59 33-57" stroke="#fff" stroke-opacity=".75" fill="none"/>
  ${eye(-14, -76, 5)}${eye(14, -76, 5)}<path d="M-4-69Q0-71 4-69 3-64 0-63-3-64-4-69z" fill="${NOSE}"/><path d="M0-63v4M-5-57Q-2-55 0-59 2-55 5-57" stroke="#8d5a54" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  ${bow(0, -46)}<g class="held"></g>
  <g class="paws"><ellipse cx="-9" cy="-40" rx="5" ry="6.5" fill="${PINK}"/><ellipse cx="9" cy="-40" rx="5" ry="6.5" fill="${PINK}"/></g>${hat(0, -97)}`;
}
const leg = (c, x, y, col) => `<g transform="translate(${x} ${y})"><g class="leg ${c}"><path d="M-6-6H6L5 8H-4z" fill="${col}"/><ellipse cx="3" cy="10" rx="8" ry="4" fill="${PINK}"/></g></g>`;
function side(id) {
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
  <path d="M56-34 40-38M56-32 40-30" stroke="#fff" stroke-opacity=".8"/>${bow(26, -18, .8)}${hat(37, -64, 12)}`;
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
  { id: 'tunnel', name: 'Tunnel', cost: 30, need: 2, at: [1, 325], from: [1, 236], box: '-66 -74 132 82', doing: 'is in the tunnel',
    back: `<path d="M-58 0V-34Q-58-62-40-62H40Q58-62 58-34V0z" fill="#2f8a70"/>`,
    front: `<path fill-rule="evenodd" d="M-40 0V-34Q-40-64-20-64H34Q56-64 56-34V0zM0-32a14 14 0 1 0 28 0a14 14 0 1 0-28 0z" fill="#4cc19c"/><path d="M-20-64Q-2-60-2-34V0M12-64Q28-60 28-34V0" stroke="#35a583" stroke-width="5" fill="none"/><circle cx="14" cy="-32" r="15" fill="none" stroke="#8be0c5" stroke-width="4"/><path d="M-40 2V-34Q-40-64-20-64" stroke="#8be0c5" stroke-width="5" fill="none"/>` },
  { id: 'sand', name: 'Sand bath', cost: 35, need: 2, at: [1, 190], box: '-60 -50 120 60', doing: 'is rolling in the sand',
    back: `<ellipse cy="-14" rx="52" ry="9" fill="#c9a468"/>`,
    front: `<path d="M-54-15Q0 2 54-15L46 2H-46z" fill="#7bb8e8"/><path d="M-49-17Q-20-24 0-17T49-17Q20-4 0-5T-49-17z" fill="#ecd29b"/>` },
  { id: 'level3', name: 'Third floor', cost: 80, need: 2, box: '-50 -120 100 132', level: true, art: `<path d="M-44 0H44M-44-50H10M-10-100H44" stroke="#d99a5b" stroke-width="9" stroke-linecap="round"/><path d="M20 0V-62M38 0V-62M20-12H38M20-26H38M20-40H38M20-54H38M-38-50V-112M-20-50V-112M-38-62H-20M-38-76H-20M-38-90H-20M-38-104H-20" stroke="#ffe0b0" stroke-width="4"/>` },
  { id: 'hammock', name: 'Hammock', cost: 45, need: 3, at: [2, 268], box: '-66 -104 132 108', doing: 'is having a nap in the hammock',
    back: `<path d="M-58 2V-90M58 2V-90" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/><g class="sway"><path d="M-56-82Q-40-54-36-46M56-82Q40-54 36-46" stroke="#ffe0b0" stroke-width="3" fill="none"/></g>`,
    front: `<g class="sway"><path d="M-56-82Q-50-20 0-18 50-20 56-82 42-40 0-38-42-40-56-82z" fill="#e0679a"/><path d="M-47-52Q-30-26 0-25 30-26 47-52" stroke="#ffc2da" stroke-width="4" fill="none" stroke-dasharray="8 7"/></g>` },
  { id: 'piano', name: 'Tiny piano', cost: 60, need: 3, at: [2, 140], box: '-50 -84 100 90', doing: 'is practising the piano',
    back: '', front: `<path d="M-44 0V-34H44V0H34V-16H-34V0z" fill="#7a3f2b"/><rect x="-44" y="-40" width="88" height="9" rx="2" fill="#93503a"/>${KEYS8.map(i => `<rect class="key" x="${-40 + i * 10}" y="-38" width="9" height="10" rx="1" fill="#fff"/>`).join('')}${[0, 1, 3, 4, 5].map(i => `<rect x="${-34 + i * 10}" y="-38" width="5" height="5" fill="#222"/>`).join('')}<g class="notes"></g>` },
  { id: 'castle', name: 'Castle', cost: 90, need: 3, at: [2, 405], box: '-62 -140 124 146', doing: 'is on top of the castle',
    back: `<path d="M-34 0V-96H-20V-84H-7V-96H7V-84H20V-96H34V0z" fill="#8f86c9"/>`,
    front: `<path d="M-34 0V-70H34V0z" fill="#aaa2df"/><path d="M-34-70H34" stroke="#8f86c9" stroke-width="6"/><path d="M-15 0V-22A15 15 0 0 1 15-22V0z" fill="#4b4282"/><path d="M-58 0V-82H-34V0zM34 0V-82H58V0z" fill="#c0b9ee"/><path d="M-63-80-46-118-29-80zM29-80 46-118 63-80z" fill="#ff8266"/><path d="M-46-118v-14l13 5-13 5M46-118v-14l13 5-13 5" fill="#ffd34d" stroke="#ffd34d" stroke-width="2"/><path d="M-50-58h8v14h-8zM42-58h8v14h-8z" fill="#4b4282"/>` },
  { id: 'bow', name: 'Bow tie', cost: 20, wear: true, box: '-44 -108 88 84' },
  { id: 'hat', name: 'Wizard hat', cost: 50, wear: true, box: '-44 -144 88 120' },
  { id: 'seeds', name: 'Sunflower seeds', cost: 2, treat: true, box: '-16 -16 32 32', art: `<g fill="#4a4245" stroke="#f3eee6" stroke-width="1.5"><path d="M0-11Q7 0 0 10-7 0 0-11z"/><path d="M0-11Q7 0 0 10-7 0 0-11z" transform="translate(-9 3) rotate(-28)"/><path d="M0-11Q7 0 0 10-7 0 0-11z" transform="translate(9 3) rotate(28)"/></g>` },
  { id: 'cucumber', name: 'Cucumber', cost: 3, treat: true, box: '-16 -16 32 32', art: `<circle r="13" fill="#3f8f4d"/><circle r="10.5" fill="#cdeab0"/><g fill="#f5fbe6"><ellipse cy="-5" rx="1.5" ry="3"/><ellipse cy="5" rx="1.5" ry="3"/><ellipse cx="-5" rx="3" ry="1.5"/><ellipse cx="5" rx="3" ry="1.5"/></g>` },
  { id: 'broccoli', name: 'Broccoli', cost: 4, treat: true, box: '-16 -16 32 32', art: `<path d="M-4 0H4L3 13H-3z" fill="#a9d184"/><g fill="#3f9a55"><circle cx="-7" cy="-2" r="6"/><circle cx="7" cy="-2" r="6"/><circle cy="-7" r="7.5"/></g>` },
  { id: 'strawberry', name: 'Strawberry', cost: 5, treat: true, box: '-16 -16 32 32', art: `<path d="M0 13C-9 8-13-1-10-7-5-11 5-11 10-7 13-1 9 8 0 13z" fill="#e8434f"/><path d="M-9-8 0-4 9-8 3-10 0-15-3-10z" fill="#4da35a"/><g fill="#ffe08a"><circle cx="-5" cy="0" r="1"/><circle cx="4" cy="1" r="1"/><circle cx="0" cy="6" r="1"/></g>` }
];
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
const FH = 170, LADDER = [445, 35], SIZE = .8, PLACE = { house: [0, 68], bowl: [0, 300] };
const floorY = f => -f * FH;
let h = { x: 130, y: 0, dir: 1, pose: 'up', rot: 0, size: SIZE, floor: 0 }, wish = null, food = null, living = 0, el = {};
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function bedding(y, x0, x1, deep) {
  let d = `M${x0} ${y + deep}V${y}`; for (let x = x0, i = 0; x < x1; x += 14, i++) d += `Q${x + 7} ${y - 4 - (i * 7 % 5)} ${Math.min(x + 14, x1)} ${y - (i % 3)}`;
  let c = ''; for (let x = x0 + 8, i = 0; x < x1 - 10; x += 17, i++) c += `M${x} ${y + 3 + i * 5 % Math.max(5, deep - 6)}q5-4 9 1`;
  return `<path d="${d}V${y + deep}z" fill="#edc98a"/><path d="${c}" stroke="#d3a762" stroke-width="2" fill="none" stroke-linecap="round"/>`;
}
function drawCage() {
  const n = levels(), top = -(n * FH) - 10, put = (id, [f, x], art, front) => art ? `<g class="t-${id}"${front ? ` data-front="${id}"` : ''} data-send="${id}" transform="translate(${x} ${floorY(f)})">${art}</g>` : '';
  const mine = THINGS.filter(t => t.at && has(t.id));
  let bars = '', shelves = '', ladders = '';
  for (let x = 20; x < 480; x += 22) bars += `M${x} ${top}V-4`;
  for (let f = 1; f < n; f++) {
    const g = LADDER[f - 1], y = floorY(f);
    [[6, g - 27], [g + 27, 474]].forEach(([a, b]) => { if (b - a > 12) shelves += `<rect x="${a}" y="${y}" width="${b - a}" height="10" rx="3" fill="#d99a5b"/>` + bedding(y, a + 2, b - 2, 4); });
    let rungs = ''; for (let r = y + 14; r < y + FH; r += 20) rungs += `M${g - 15} ${r}H${g + 15}`;
    ladders += `<path d="M${g - 15} ${y - 26}V${y + FH}M${g + 15} ${y - 26}V${y + FH}${rungs}" stroke="#ffe0b0" stroke-width="5" stroke-linecap="round"/>`;
  }
  $('cageArt').innerHTML = `<svg viewBox="0 ${top - 10} 480 ${-top + 46}" role="img" aria-label="${esc(petName())} in a cage with ${n} ${n === 1 ? 'floor' : 'floors'}">
    <defs><clipPath id="tub"><rect x="4" y="${top - 4}" width="472" height="${-top + 36}" rx="20"/></clipPath></defs><g clip-path="url(#tub)"><rect y="${top - 4}" width="480" height="${-top + 36}" fill="#47799e"/><path d="${bars}" stroke="#6f9bbb" stroke-width="2"/>${has('lights') ? `<g transform="translate(0 ${top + 4})">${lights(480)}</g>` : ''}
    ${shelves}${ladders}
    <g transform="translate(338 -112)"><rect x="-13" y="-36" width="26" height="62" rx="8" fill="#bfe4f5"/><rect x="-13" y="-10" width="26" height="36" rx="8" fill="#7cc4e8"/><rect x="-14" y="22" width="28" height="9" rx="3" fill="#ff8266"/><path d="M0 30v10l7 9" stroke="#dde6ea" stroke-width="5" fill="none"/></g>
    ${put('house', PLACE.house, HOUSE.back)}${mine.map(t => put(t.id, t.at, t.back)).join('')}
    <g id="ham" data-send="pat"><g class="p-up">${upright('h')}</g><g class="p-side">${side('h')}</g><g class="p-zz">${curled('h')}</g></g>
    ${put('house', PLACE.house, HOUSE.front, 1)}${put('bowl', PLACE.bowl, BOWL, 1)}${mine.map(t => put(t.id, t.at, t.front, 1)).join('')}
    <g id="before"></g>${bedding(0, 4, 476, 32)}</g><g id="fx" aria-hidden="true"></g><rect x="4" y="${top - 4}" width="472" height="${-top + 36}" rx="20" fill="none" stroke="#0a3541" stroke-width="6"/></svg>`;
  const root = $('cageArt').firstChild, all = s => [...root.querySelectorAll(s)];
  el = { root, all, ham: root.querySelector('#ham'), poses: { up: root.querySelector('.p-up'), side: root.querySelector('.p-side'), zz: root.querySelector('.p-zz') }, la: all('.leg.a'), lb: all('.leg.b'), fx: root.querySelector('#fx'), before: root.querySelector('#before') };
  layer(using);
  dress($('ham')); fillBowl(); paintHam();
}
const dress = g => ['bow', 'hat'].forEach(w => g.querySelectorAll('.w-' + w).forEach(x => { x.style.display = pet().wear.includes(w) ? '' : 'none'; }));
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
async function walk(x) {
  const from = h.x, far = Math.abs(x - from); if (far < 2) return;
  Object.assign(h, { pose: 'side', dir: x > from ? 1 : -1, rot: 0, size: SIZE, y: floorY(h.floor) });
  await during(far * 9, (p, t) => { h.x = from + (x - from) * p; h.y = floorY(h.floor) - Math.abs(Math.sin(t * 11)) * 1.5; stride(Math.sin(t * 11) * 28); }, { still: 0 });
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
    await during(8000, (p, t) => { stride(Math.sin(t * 20) * 32); h.y = -11 - Math.abs(Math.sin(t * 20)) * 2; turn('.t-wheel .spin', -t * 260, 0, -68); }); stride(0); await step('', stand);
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
  async bowl() {
    layer('bowl'); h.pose = 'up'; const bite = food && thing(food), held = el.root.querySelector('.held');
    if (bite) { held.innerHTML = `<g transform="translate(0 -45)">${bite.art}</g>`; const name = bite.name.toLowerCase(); food = null; fillBowl(); say(`is eating the ${name}`); }
    await during(bite ? 5200 : 2600, (p, t) => { if (!bite) { h.dir = Math.sin(t * 3) > 0 ? 1 : -1; return; } hands(-3 + Math.sin(t * 18)); cheeks(1 + .28 * p); held.firstChild.setAttribute('transform', `translate(0 ${-46 + Math.sin(t * 18)}) scale(${1 - p * .75})`); }, { cut: !bite });
    held.innerHTML = ''; hands(0); h.dir = 1;
    if (bite) { float('♥', h.x, -92); await during(900, () => {}); } cheeks(1); layer('');
  },
  async wash() { h.pose = 'up'; await during(3600, (p, t) => { hands(-20 + Math.sin(t * 11) * 6, Math.sin(t * 5.5) * 8); shut(true); }); hands(0); shut(false); },
  async look() { h.pose = 'up'; await during(3200, (p, t) => { h.dir = t % 2 > 1 ? -1 : 1; shut(t % 1.9 > 1.75); }); h.dir = 1; shut(false); },
  async pat() { h.pose = 'up'; const y = floorY(h.floor); float('♥', h.x, h.y - 88); await during(1300, (p, t) => { h.y = y - Math.abs(Math.sin(t * 7)) * 14 * (1 - p); shut(true); }); h.y = y; shut(false); }
};
const SAYS = { house: 'is asleep in the house', wash: 'is having a wash', look: 'is looking around', pat: 'likes that', bowl: 'is checking the bowl' };
async function live() {
  const me = ++living; let last = ''; layer('');
  // Somewhere sensible to start, in case the cage was left halfway through something
  Object.assign(h, { rot: 0, size: SIZE, pose: 'up', dir: 1, y: floorY(h.floor), x: Math.min(440, Math.max(40, h.x)) });
  try {
    await during(600, () => {});
    while (me === living) {
      const asked = !!wish; let to = wish; wish = null;
      if (!to) { const free = ['house', 'wash', 'look', ...THINGS.filter(t => t.at && has(t.id)).flatMap(t => [t.id, t.id])]; do to = food ? 'bowl' : pick(free); while (to === last && free.length > 1 && !food); }
      last = to;
      const t = thing(to), at = t ? t.from || t.at : PLACE[to];
      if (at) { say('is on the move'); if (!await goTo(at)) continue; }
      else if (!asked && Math.random() < .6) { say('is on the move'); await walk(pick([130, 250, 330])); if (wish) continue; }
      say(t ? t.doing : SAYS[to]);
      await ACTS[to](asked);
      Object.assign(h, { rot: 0, size: SIZE, y: floorY(h.floor) });
    }
  } catch (e) { if (e !== LEFT) throw e; }
}
const send = id => { wish = id; };

// ---- the cage page ----
const GROUPS = [['Treats', t => t.treat], ['Toys and floors', t => t.at || t.art && !t.treat], ['Outfits', t => t.wear]];
function shopArt(t) {
  if (t.wear) return `<g class="only-${t.id}">${upright('s' + t.id)}</g>`;
  return t.art || (t.back || '') + (t.front || '');
}
function shopRow(t) {
  const p = pet(), short = t.cost - p.stars, own = has(t.id);
  let act, off = false;
  if (own && t.wear) act = p.wear.includes(t.id) ? 'Take off' : 'Wear';
  else if (own && t.at) act = 'Go and play';
  else if (own) { act = 'In the cage'; off = true; }
  else if (t.need > levels()) { act = `Needs the ${t.need === 2 ? 'second' : 'third'} floor`; off = true; }
  else if (short > 0) { act = `${short} more ${short === 1 ? 'star' : 'stars'}`; off = true; }
  else act = t.treat ? 'Give' : 'Get';
  return `<li><svg viewBox="${t.box}" aria-hidden="true">${shopArt(t)}</svg><span><b>${t.name}</b>${own ? '' : `<small>★ ${t.cost}</small>`}</span><button data-buy="${t.id}"${off ? ' disabled' : ''} aria-label="${t.name}: ${act}">${act}</button></li>`;
}
function paintShop() {
  const p = pet();
  $('shopStars').textContent = `★ ${p.stars} to spend`;
  $('shop').innerHTML = GROUPS.map(([t, f]) => `<h2>${t}</h2><ul>${THINGS.filter(f).map(shopRow).join('')}</ul>`).join('');
  paintStars();
}
function paintName(editing) {
  const p = pet();
  $('petTitle').textContent = p.name ? `${p.name}’s cage` : 'Your hamster’s cage';
  $('petName').innerHTML = p.name && !editing ? '<button class="link" id="rename">Change name</button>' : `<form id="nameForm"><label for="nameIn">What is your hamster called?</label><span><input id="nameIn" maxlength="14" autocomplete="off" value="${esc(p.name)}"><button class="big">Save</button></span></form>`;
  if (!editing) return;
  $('nameIn').focus();
}
function buy(id) {
  const t = thing(id), p = pet();
  if (has(id)) {
    if (t.wear) { p.wear = p.wear.includes(id) ? p.wear.filter(w => w !== id) : [...p.wear, id]; dress($('ham')); send('pat'); }
    else send(id);
  } else {
    if (p.stars < t.cost || t.need > levels()) return;
    p.stars -= t.cost;
    if (t.treat) { food = id; fillBowl(); send('bowl'); }
    else { p.own.push(id); if (t.wear) { p.wear.push(id); dress($('ham')); send('pat'); } else { drawCage(); if (t.at) send(id); } }
  }
  save(); paintShop();
  const b = $('shop').querySelector(`[data-buy="${id}"]`); if (b && !b.disabled) b.focus({ preventScroll: true });
  $('cageArt').scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}
function showCage() {
  if (!$('cageArt')) {
    $('cage').innerHTML = `<h1 id="petTitle"></h1><div class="cageGrid"><div><div id="cageArt"></div><p id="petSay" class="look"></p><div id="petName"></div></div>
      <div class="shopBox"><p id="shopStars" class="msg"></p><div id="shop"></div></div></div>
      <details><summary>How to earn stars</summary><ul class="soft"><li>Finish a rhythm: 1, and 1 more for tapping on to the last bar</li><li>Find the barlines: 1</li><li>Every two shapes: 1</li>${PLAN.some(x => x[0] === 'ear') ? '<li>Every jump by ear: 1</li>' : ''}<li>Play a phrase, however it went: 3</li><li>Finish the whole daily plan: ${PLAN_BONUS} extra</li><li>Every two answers that are spot on: 1 extra</li><li>A phrase the piano hears as spot on: 1 extra</li></ul><p class="soft">Most stars are for trying, and a wrong answer never loses any. Each activity gives stars for up to twice its daily plan.</p></details>`;
    $('cageArt').onclick = e => { const g = e.target.closest('[data-send]'); if (g) send(g.dataset.send); };
    $('shop').onclick = e => { const b = e.target.closest('[data-buy]'); if (b) buy(b.dataset.buy); };
    $('petName').onclick = e => { if (e.target.id === 'rename') paintName(true); };
    $('petName').onsubmit = e => { e.preventDefault(); const v = $('nameIn').value.trim(); if (!v) return; pet().name = v; save(); paintName(); send('pat'); };
  }
  drawCage(); paintShop(); paintName(); live();
}
const leaveCage = () => { living++; };
return { earn, accuracyStars, planBonus, petRules, keptGoing, paintStars, paintPetCard, showCage, leaveCage };
})();
