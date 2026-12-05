import './style.css';
import { Game, MAX_BALLOONS, WORDS_PER_LEVEL, baseLetter } from './core/game.ts';
import { KEYS } from './core/words.ts';
import type { Lang } from './core/words.ts';

const LANG_KEY = 'popword.lang';
const BEST_KEY = (l: Lang) => `popword.best.${l}`;

const T = {
  en: {
    tagline: 'Guess the word before all your balloons pop!',
    choose: 'Choose your language',
    best: 'Best',
    streak: 'Streak',
    level: 'Level',
    levelUp: (n: number) => `Level ${n}!`,
    levelReached: 'level',
    score: 'Score',
    over: 'Oh no, all popped!',
    theWord: 'The word was',
    again: 'Play again',
    language: 'Language',
    perfect: 'Perfect!',
    nice: ['Nice!', 'Great!', 'Yes!', 'Super!'],
    words: 'words',
    bestRun: 'Best run',
    newBest: 'New best!',
    how: 'Wrong letters pop a balloon. Short words first, longer every level.',
  },
  es: {
    tagline: '¡Adiviná la palabra antes de que exploten todos tus globos!',
    choose: 'Elegí tu idioma',
    best: 'Récord',
    streak: 'Racha',
    level: 'Nivel',
    levelUp: (n: number) => `¡Nivel ${n}!`,
    levelReached: 'nivel',
    score: 'Puntos',
    over: '¡Uy, explotaron todos!',
    theWord: 'La palabra era',
    again: 'Jugar de nuevo',
    language: 'Idioma',
    perfect: '¡Perfecto!',
    nice: ['¡Bien!', '¡Genial!', '¡Sí!', '¡Bravo!'],
    words: 'palabras',
    bestRun: 'Mejor racha',
    newBest: '¡Nuevo récord!',
    how: 'Cada letra equivocada revienta un globo. Primero palabras cortas, más largas en cada nivel.',
  },
};

const COLORS = ['#ff5d7a', '#ffd34d', '#4cc3ff', '#8fd16a', '#b06bff', '#ff8a3d'];
/** where each balloon floats (it pops from the last one down) */
const SPOTS: [number, number][] = [
  [160, 58],
  [114, 82],
  [206, 82],
  [130, 128],
  [190, 128],
  [160, 104],
];
const HAND: [number, number] = [160, 200];

interface Best {
  level: number;
  streak: number;
  score: number;
}

function loadBest(l: Lang): Best {
  try {
    return { level: 1, streak: 0, score: 0, ...JSON.parse(localStorage.getItem(BEST_KEY(l)) ?? '{}') };
  } catch {
    return { level: 1, streak: 0, score: 0 };
  }
}

// ---- the night scene: sky, moon, hills, grass and the kid ----

/** tiny stable random so the scene looks the same every time */
function seeded(n: number): number {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/** height of the far hill's top edge at x (it's 3 curves: see the "hill far" path below) */
function farHillY(x: number): number {
  const segs: [number, number, number, number, number, number][] = [
    [0, 246, 50, 226, 110, 238],
    [110, 238, 170, 250, 220, 232],
    [220, 232, 270, 214, 320, 240],
  ];
  const s = segs.find((g) => x <= g[4]) ?? segs[2];
  const q = (a: number, b: number, c: number, t: number) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (q(s[0], s[2], s[4], mid) < x) lo = mid;
    else hi = mid;
  }
  return q(s[1], s[3], s[5], lo);
}

function sceneSvg(): string {
  // the sky reaches above the drawing (tall phones show more of it), so stars and clouds go up there too
  const stars = Array.from({ length: 220 }, (_, i) => {
    const x = -1000 + seeded(i) * 2320;
    const y = -130 + seeded(i + 100) * 320;
    const r = seeded(i + 200) < 0.15 ? 1.8 : seeded(i + 300) < 0.5 ? 1.1 : 0.7;
    return `<circle class="tw" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" style="animation-delay:${(seeded(i + 400) * 4).toFixed(2)}s" />`;
  }).join('');
  const sparkles = [[34, 40], [120, 22], [214, 110], [300, 150], [70, 150], [190, -40], [40, -90], [280, -70]]
    .map(([x, y], i) => `<path class="tw spark" d="M${x} ${y - 5} L${x + 1.2} ${y - 1.2} L${x + 5} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 5} L${x - 1.2} ${y + 1.2} L${x - 5} ${y} L${x - 1.2} ${y - 1.2} Z" style="animation-delay:${i * 0.7}s" />`)
    .join('');
  const craters = [[-7, -6, 4.5], [6, 4, 3.2], [-3, 9, 2.4], [9, -8, 2], [-11, 4, 1.8]]
    .map(([x, y, r]) => `<circle cx="${262 + x}" cy="${50 + y}" r="${r}" />`)
    .join('');
  // far hill trees: little cypress silhouettes, planted on the hill line
  const farTrees = [22, 38, 94, 176, 262, 298]
    .map((x) => [x, farHillY(x) + 4])
    .map(([x, y], i) => {
      // a little pine: trunk into the ground, two stacked layers, wide at the bottom
      const h = 16 + (i % 2) * 5;
      return `<rect x="${x - 1.5}" y="${y - 4}" width="3" height="8" /><path d="M${x - 8} ${y - 3} L${x} ${y - h * 0.65} L${x + 8} ${y - 3} Z M${x - 6} ${y - h * 0.45} L${x} ${y - h} L${x + 6} ${y - h * 0.45} Z" />`;
    })
    .join('');
  // grass blades along the front hill, and some flowers
  const blades = Array.from({ length: 500 }, (_, i) => {
    const x = -1000 + i * 4.6 + seeded(i + 500) * 3;
    const top = 272 - 4 * Math.sin((x / 320) * Math.PI * 2) - 2;
    const h = 5 + seeded(i + 600) * 7;
    const lean = (seeded(i + 700) - 0.5) * 6;
    return `<path d="M${x.toFixed(1)} ${(top + 4).toFixed(1)} q${(lean / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}" />`;
  }).join('');
  const flowerColors = ['#ff9fb8', '#ffd34d', '#b5e8ff', '#e2c6ff'];
  const flowers = Array.from({ length: 80 }, (_, i) => {
    const x = -1000 + seeded(i + 800) * 2320;
    if (Math.abs(x - 160) < 22) return '';
    const y = 280 + seeded(i + 900) * 16;
    const c = flowerColors[i % 4];
    return `<g class="flower"><path d="M${x.toFixed(1)} ${y.toFixed(1)} v-5" />${[0, 72, 144, 216, 288]
      .map((a) => `<circle cx="${(x + Math.cos((a * Math.PI) / 180) * 2.2).toFixed(1)}" cy="${(y - 6 + Math.sin((a * Math.PI) / 180) * 2.2).toFixed(1)}" r="1.6" fill="${c}" />`)
      .join('')}<circle cx="${x.toFixed(1)}" cy="${(y - 6).toFixed(1)}" r="1.2" fill="#fff6c4" /></g>`;
  }).join('');
  // puffy clouds of different sizes; each drifts at its own pace, some pass over the moon
  const clouds = (
    [
      [44, 66, 1, 30, 0.12], [250, 150, 1.1, 42, 0.12], [150, 28, 0.7, 36, 0.09], [300, 96, 0.8, 26, 0.1],
      [92, 124, 0.6, 22, 0.08], [205, 192, 0.85, 34, 0.1], [20, 178, 0.65, 40, 0.08], [236, 40, 0.75, 24, 0.14],
      [70, -20, 0.9, 38, 0.1], [230, -60, 1, 32, 0.09], [120, -105, 0.7, 28, 0.08], [300, -10, 0.6, 44, 0.1],
    ] as [number, number, number, number, number][]
  )
    .map(([x, y, s, dur, a], i) => `
        <g class="cloud" style="--dur:${dur}s;--dx:${i % 2 ? -26 : 30}px;--a:${a}">
          <g transform="translate(${x} ${y}) scale(${s})">
            <ellipse cx="0" cy="4" rx="38" ry="11" /><ellipse cx="-12" cy="-4" rx="17" ry="11" /><ellipse cx="10" cy="-8" rx="21" ry="14" /><ellipse cx="26" cy="0" rx="12" ry="8" />
            <path class="rim" d="M-4 -18 Q12 -27 30 -12" />
          </g>
        </g>`)
    .join('');
  const flies = Array.from({ length: 7 }, (_, i) => `<circle class="fly" cx="${(20 + seeded(i + 1000) * 280).toFixed(1)}" cy="${(220 + seeded(i + 1100) * 50).toFixed(1)}" r="1.6" style="animation-delay:${(i * 0.9).toFixed(1)}s" />`).join('');

  return `
      <svg viewBox="0 0 320 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
        <defs>
          <radialGradient id="shine" cx="35%" cy="30%" r="60%">
            <stop offset="0" stop-color="#fff" stop-opacity="0.55" />
            <stop offset="1" stop-color="#fff" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="moonGlow">
            <stop offset="0.35" stop-color="#fff3c4" stop-opacity="0.35" />
            <stop offset="1" stop-color="#fff3c4" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#3f8a6e" />
            <stop offset="1" stop-color="#245244" />
          </linearGradient>
          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#2d5e5c" />
            <stop offset="1" stop-color="#1f3f45" />
          </linearGradient>
        </defs>
        <g class="stars">${stars}${sparkles}</g>
        <line class="shooting" x1="40" y1="30" x2="70" y2="18" />
        <g class="moon">
          <circle cx="262" cy="50" r="58" fill="url(#moonGlow)" />
          <circle cx="262" cy="50" r="22" fill="#fff6d8" />
          <path d="M262 28 a22 22 0 0 1 0 44 a26 26 0 0 0 0 -44 Z" fill="#efe2b8" opacity="0.6" />
          <g fill="#ecdcaa">${craters}</g>
        </g>
        ${clouds}
        <path class="hill far" d="M-1000 240 Q-610 226 -220 238 Q-110 222 0 246 Q50 226 110 238 T220 232 T320 240 T430 236 T540 240 Q930 226 1320 240 V300 H-1000 Z" />
        <g class="far-trees">${farTrees}</g>
        <!-- the little house stands on the middle hill; its bottom hides behind the hill line -->
        <g class="house" transform="translate(252 264)">
          <g class="smoke">
${Array.from({ length: 8 }, (_, i) => `<circle cx="10.5" cy="-45" r="${2.6 + (i % 3) * 0.5}" style="animation-delay:${(i * 0.6).toFixed(1)}s" />`).join('')}
          </g>
          <rect class="chimney" x="7" y="-42" width="7" height="14" />
          <rect class="chimney-top" x="6" y="-44" width="9" height="3" rx="1" />
          <rect class="wall" x="-17" y="-24" width="34" height="24" />
          <rect class="wall-shade" x="9" y="-24" width="8" height="24" />
          <path class="roof" d="M-22 -22 L0 -40 L22 -22 Z" />
          <path class="eave" d="M-23 -22 L0 -41 L23 -22" />
          <path class="door" d="M-4 -1 v-10 a4 4 0 0 1 8 0 v10 Z" />
          <circle class="knob" cx="2" cy="-6" r="0.8" />
          <rect class="win" x="-14" y="-18" width="7" height="7" rx="1" />
          <rect class="win" x="7.5" y="-18" width="7" height="7" rx="1" />
          <path class="bars" d="M-10.5 -18 v7 M-14 -14.5 h7 M11 -18 v7 M7.5 -14.5 h7" />
        </g>
        <path class="hill mid" d="M-1000 258 Q-610 248 -220 256 Q-110 266 0 262 Q70 246 140 258 T320 252 T500 256 T680 252 Q1000 246 1320 256 V300 H-1000 Z" fill="url(#hillMid)" />
        <path class="hill front" d="M-1000 272 Q-610 264 -220 272 Q-110 280 0 276 Q80 264 160 272 T320 270 T480 272 T640 270 Q980 264 1320 272 V300 H-1000 Z" fill="url(#hillFront)" />
        <g class="blades">${blades}</g>
        <g>${flowers}</g>
        <g class="flies">${flies}</g>
        <g id="rig">
          <g id="strings"></g>
          <g id="balloons"></g>
          <circle class="tie" cx="${HAND[0]}" cy="${HAND[1] - 2}" r="2.4" />
          <g id="kid">
            <!-- legs, socks and sneakers -->
            <path class="leg" d="M154 268 q-2 9 -4 14" /><path class="leg" d="M166 268 q2 9 4 14" />
            <path class="sock" d="M150 280 l-1 4" /><path class="sock" d="M170 280 l1 4" />
            <path class="shoe" d="M142 286 q0 -5 6 -5 h3 q2 0 2 3 v3 h-11 Z" />
            <path class="shoe" d="M167 284 q0 -3 2 -3 h3 q6 0 6 5 v1 h-11 Z" />
            <rect class="sole" x="142" y="286" width="11" height="2" rx="1" /><rect class="sole" x="167" y="286" width="11" height="2" rx="1" />
            <!-- shorts -->
            <path class="shorts" d="M146 262 h28 v8 q-3 2 -6 0 l-2 -3 h-12 l-2 3 q-3 2 -6 0 Z" />
            <!-- scarf tail flapping behind -->
            <path class="scarf-tail" d="M150 245 q-12 2 -20 -2 q6 6 2 10 q10 0 18 -4 Z" />
            <!-- arms with sleeves -->
            <path class="arm" d="M168 248 Q172 222 ${HAND[0]} ${HAND[1] + 3}" />
            <path class="sleeve" d="M166 244 q6 -2 8 3 l-2 6 q-4 -1 -6 -3 Z" />
            <path class="arm" d="M150 250 Q138 256 136 266" />
            <path class="sleeve" d="M152 245 q-8 0 -9 6 l5 3 q3 -3 4 -5 Z" />
            <circle class="hand" cx="136" cy="267" r="3.4" />
            <!-- shirt with a star -->
            <rect class="body" x="146" y="242" width="28" height="23" rx="10" />
            <path class="star" d="M160 248 l1.8 3.6 4 .6 -2.9 2.8 .7 4 -3.6 -1.9 -3.6 1.9 .7 -4 -2.9 -2.8 4 -.6 Z" />
            <!-- scarf around the neck -->
            <rect class="scarf" x="147" y="239" width="26" height="6" rx="3" />
            <!-- head -->
            <circle class="ear" cx="143.5" cy="228" r="3.6" /><circle class="ear" cx="176.5" cy="228" r="3.6" />
            <circle class="head" cx="160" cy="226" r="17" />
            <path class="hair" d="M142 226 Q141 208 156 206 Q160 201 166 204 Q178 206 178 224 Q173 216 166 215 Q168 219 165 221 Q160 214 152 216 Q147 219 142 226 Z" />
            <path class="hair" d="M161 205 q3 -7 9 -6 q-4 2 -5 7 Z" />
            <g id="face">
              <path class="brow" d="M150 220 q4 -2 7 0" /><path class="brow" d="M163 220 q4 -2 7 0" />
              <circle class="eye" cx="154" cy="227" r="2.6" /><circle class="eye" cx="166" cy="227" r="2.6" />
              <circle class="glint" cx="155" cy="226" r="0.9" /><circle class="glint" cx="167" cy="226" r="0.9" />
              <path class="nose" d="M159.5 230 q1 1.4 2 0" />
              <path id="mouth" class="mouth" d="M155 234 Q160 238 165 234" />
              <circle class="blush" cx="149.5" cy="232.5" r="2.8" /><circle class="blush" cx="170.5" cy="232.5" r="2.8" />
            </g>
            <circle class="hand" cx="${HAND[0]}" cy="${HAND[1]}" r="3.6" />
          </g>
        </g>
      </svg>`;
}

// ---- page skeleton ----

const app = document.getElementById('app')!;
app.innerHTML = `
  <div id="menu" class="screen show">
    <div class="menu-card">
      <h1 class="title">Pop<span>Word</span></h1>
      <div class="menu-balloons" aria-hidden="true">${COLORS.slice(0, 5).map((c, i) => `<i style="--c:${c};--d:${i * 0.3}s"></i>`).join('')}</div>
      <p class="tagline" id="tagline"></p>
      <p class="choose" id="choose"></p>
      <div class="langs">
        <button class="lang" data-lang="en"><b>English</b><span id="best-en"></span></button>
        <button class="lang" data-lang="es"><b>Español</b><span id="best-es"></span></button>
      </div>
    </div>
  </div>

  <div id="play" class="screen">
    <header class="hud">
      <button class="chip lang-chip" id="toMenu" aria-label="Change language"></button>
      <button class="chip hint" id="hint" aria-label="Hint: show one letter">💡 <b id="hints">2</b></button>
      <div class="stat"><span id="lLevel"></span><b id="level">1</b><i class="dots" id="dots"></i></div>
      <div class="stat"><span id="lScore"></span><b id="score">0</b></div>
    </header>
    <div class="scene" id="scene">
      ${sceneSvg()}
      <div class="toast" id="toast"></div>
    </div>
    <div class="clue" id="clue"></div>
    <div class="word" id="word"></div>
    <div class="keyboard" id="keyboard"></div>
  </div>

  <div id="over" class="overlay">
    <div class="panel">
      <h2 id="overTitle"></h2>
      <p class="was" id="was"></p>
      <div class="reveal" id="reveal"></div>
      <div class="stats" id="stats"></div>
      <p class="newbest" id="newbest"></p>
      <button class="btn" id="again"></button>
      <button class="btn ghost" id="langBtn"></button>
    </div>
  </div>
`;

const $ = (id: string) => document.getElementById(id)!;
const svgNS = 'http://www.w3.org/2000/svg';

let lang: Lang = (localStorage.getItem(LANG_KEY) as Lang) || 'en';
let game: Game;
let advanceTimer = 0;

// ---- balloons ----

function buildBalloons(): void {
  const g = $('balloons');
  const strings = $('strings');
  g.innerHTML = '';
  strings.innerHTML = '';
  // every string sits behind every balloon, running from its knot down to the hand
  SPOTS.forEach(([x, y], i) => {
    const str = document.createElementNS(svgNS, 'path');
    str.setAttribute('class', 'string');
    str.id = `s${i}`;
    const ky = y + 33;
    str.setAttribute('d', `M${x} ${ky} C${x} ${ky + 22} ${HAND[0] + (x - HAND[0]) * 0.25} ${HAND[1] - 26} ${HAND[0]} ${HAND[1] - 2}`);
    strings.appendChild(str);
    const b = document.createElementNS(svgNS, 'g');
    b.setAttribute('class', 'balloon');
    b.id = `b${i}`;
    const c = COLORS[i];
    b.innerHTML = `
      <g class="skin" style="transform-origin:${x}px ${y}px">
        <ellipse cx="${x}" cy="${y}" rx="25" ry="30" fill="${c}" />
        <ellipse cx="${x}" cy="${y}" rx="25" ry="30" fill="url(#shine)" />
        <path d="M${x - 4} ${y + 33} L${x + 4} ${y + 33} L${x} ${y + 28} Z" fill="${c}" />
      </g>
      <g class="burst" style="transform-origin:${x}px ${y}px">
        ${Array.from({ length: 8 }, (_, k) => {
          const a = (k / 8) * Math.PI * 2;
          return `<line x1="${x + Math.cos(a) * 14}" y1="${y + Math.sin(a) * 14}" x2="${x + Math.cos(a) * 30}" y2="${y + Math.sin(a) * 30}" stroke="${c}" />`;
        }).join('')}
      </g>`;
    g.appendChild(b);
  });
}

/** show the right number of balloons; animate the ones that change */
function syncBalloons(animate: boolean): void {
  for (let i = 0; i < MAX_BALLOONS; i++) {
    const els = [$(`b${i}`), $(`s${i}`)]; // the balloon and its string change together
    const want = i < game.balloons;
    const has = !els[0].classList.contains('gone');
    for (const el of els) {
      if (want && !has) {
        el.classList.remove('gone', 'pop');
        if (animate) {
          el.classList.remove('inflate');
          void el.getBoundingClientRect();
          el.classList.add('inflate');
        }
      } else if (!want && has) {
        if (animate) {
          el.classList.remove('inflate');
          el.classList.add('pop');
          setTimeout(() => el.classList.add('gone'), 380);
        } else el.classList.add('gone');
      }
    }
  }
  $('rig').classList.toggle('empty', game.balloons === 0);
  // fewer balloons, the lower you float
  $('rig').style.setProperty('--sink', `${(MAX_BALLOONS - game.balloons) * 6}px`);
  const mouth = $('mouth');
  if (game.status === 'over') mouth.setAttribute('d', 'M155 236 Q160 231 165 236');
  else if (game.balloons <= 2) mouth.setAttribute('d', 'M157 235 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0');
  else mouth.setAttribute('d', 'M155 234 Q160 238 165 234');
}

// ---- word and keyboard ----

function renderWord(): void {
  const box = $('word');
  box.innerHTML = '';
  const n = game.word.length;
  box.style.setProperty('--n', String(n));
  [...game.word].forEach((ch, i) => {
    const s = document.createElement('span');
    s.className = 'slot';
    if (game.shown[i]) {
      s.textContent = ch;
      s.classList.add('on');
      if (game.status === 'over' && !game.tried.has(baseLetter(ch))) s.classList.add('missed');
    }
    box.appendChild(s);
  });
  if (game.status === 'solved') box.classList.add('solved');
  else box.classList.remove('solved');
  $('clue').textContent = `${game.category.emoji} ${game.category.label}`;
}

function buildKeyboard(): void {
  const kb = $('keyboard');
  kb.innerHTML = '';
  for (const row of KEYS[lang]) {
    const r = document.createElement('div');
    r.className = 'row';
    for (const k of row) {
      const b = document.createElement('button');
      b.className = 'key';
      b.textContent = k;
      b.dataset.k = k;
      b.addEventListener('click', () => press(k));
      r.appendChild(b);
    }
    kb.appendChild(r);
  }
}

function renderKeys(): void {
  const letters = new Set([...game.word].map(baseLetter));
  for (const b of document.querySelectorAll<HTMLButtonElement>('.key')) {
    const k = b.dataset.k!;
    const tried = game.tried.has(k);
    b.classList.toggle('hit', tried && letters.has(k));
    b.classList.toggle('miss', tried && !letters.has(k));
    b.disabled = tried || game.status !== 'playing';
  }
}

function renderHud(): void {
  $('hints').textContent = String(game.hints);
  const hb = $('hint') as HTMLButtonElement;
  hb.disabled = game.hints <= 0 || game.status !== 'playing';
  // nudge you toward the hint when you're about to fall
  hb.classList.toggle('glow', !hb.disabled && game.balloons <= 2);
  $('level').textContent = String(game.level);
  $('dots').innerHTML = Array.from({ length: WORDS_PER_LEVEL }, (_, i) => `<b class="${i < game.levelWords ? 'on' : ''}"></b>`).join('');
  $('score').textContent = String(game.score);
}

function render(animate: boolean): void {
  renderWord();
  renderKeys();
  renderHud();
  syncBalloons(animate);
}

function toast(text: string, cls = ''): void {
  const t = $('toast');
  t.textContent = text;
  t.className = `toast ${cls}`;
  void t.offsetWidth;
  t.classList.add('show');
}

// ---- playing ----

function press(key: string): void {
  if (game.status === 'solved') {
    nextWord();
    return;
  }
  const res = game.guess(key);
  if (res === 'ignored' || res === 'used') {
    if (res === 'used') {
      const b = document.querySelector<HTMLElement>(`.key[data-k="${baseLetter(key)}"]`);
      b?.classList.remove('nudge');
      void b?.offsetWidth;
      b?.classList.add('nudge');
    }
    return;
  }
  if (res === 'miss') {
    navigator.vibrate?.(30);
    $('scene').classList.remove('shake');
    void $('scene').offsetWidth;
    $('scene').classList.add('shake');
  }
  render(true);
  afterMove();
}

/** react to the word being solved or the last balloon popping */
function afterMove(): void {
  const status = game.status as Game['status'];
  if (status === 'solved') {
    const words = T[lang].nice;
    if (game.leveledUp) toast(`${T[lang].levelUp(game.level)} +${game.lastPoints}`, 'gold big');
    else toast(game.misses === 0 ? `${T[lang].perfect} +${game.lastPoints}` : `${words[game.streak % words.length]} +${game.lastPoints}`, game.misses === 0 ? 'gold' : '');
    navigator.vibrate?.([20, 40, 20]);
    advanceTimer = window.setTimeout(nextWord, game.leveledUp ? 1800 : 1300);
  } else if (status === 'over') {
    $('rig').classList.add('fall');
    navigator.vibrate?.([60, 40, 120]);
    setTimeout(showOver, 1500);
  }
}

function hint(): void {
  const k = game.useHint();
  if (!k) return;
  render(true);
  for (const i of [...game.word].keys()) {
    if (baseLetter(game.word[i]) !== k) continue;
    const slot = $('word').children[i] as HTMLElement;
    slot.classList.add('hinted');
  }
  afterMove();
}

function nextWord(): void {
  clearTimeout(advanceTimer);
  if (game.status !== 'solved') return;
  game.nextWord();
  render(true);
  $('word').classList.remove('enter');
  void $('word').offsetWidth;
  $('word').classList.add('enter');
}

function startGame(l: Lang): void {
  lang = l;
  localStorage.setItem(LANG_KEY, l);
  document.documentElement.lang = l;
  game = new Game(l);
  const t = T[l];
  $('lLevel').textContent = t.level;
  $('lScore').textContent = t.score;
  $('toMenu').textContent = l === 'en' ? 'EN' : 'ES';
  $('rig').classList.remove('fall');
  buildBalloons();
  buildKeyboard();
  render(false);
  $('over').classList.remove('show');
  showScreen('play');
}

function showOver(): void {
  const t = T[lang];
  const best = loadBest(lang);
  const isBest = game.streak > best.streak || (game.streak === best.streak && game.score > best.score);
  if (isBest) localStorage.setItem(BEST_KEY(lang), JSON.stringify({ level: game.level, streak: game.streak, score: game.score }));
  $('overTitle').textContent = t.over;
  $('was').textContent = t.theWord;
  $('reveal').innerHTML = [...game.word]
    .map((ch) => `<span class="${game.tried.has(baseLetter(ch)) ? '' : 'missed'}">${ch}</span>`)
    .join('');
  $('stats').innerHTML = `
    <div><b>${game.level}</b><span>${t.levelReached}</span></div>
    <div><b>${game.streak}</b><span>${t.words}</span></div>
    <div><b>${game.score}</b><span>${t.score}</span></div>`;
  $('newbest').textContent = isBest && game.streak > 0 ? t.newBest : '';
  $('again').textContent = t.again;
  $('langBtn').textContent = t.language;
  $('over').classList.add('show');
}

function showScreen(id: 'menu' | 'play'): void {
  $('menu').classList.toggle('show', id === 'menu');
  $('play').classList.toggle('show', id === 'play');
}

function showMenu(): void {
  clearTimeout(advanceTimer);
  $('over').classList.remove('show');
  const t = T[lang];
  $('tagline').textContent = t.tagline;
  $('choose').textContent = t.choose;
  for (const l of ['en', 'es'] as Lang[]) {
    const b = loadBest(l);
    $(`best-${l}`).textContent = b.streak > 0 ? `${T[l].best}: ${T[l].level} ${b.level} · ${b.streak} ${T[l].words}` : T[l].how;
    document.querySelector(`.lang[data-lang="${l}"]`)!.classList.toggle('last', l === lang);
  }
  showScreen('menu');
}

for (const b of document.querySelectorAll<HTMLButtonElement>('.lang')) b.addEventListener('click', () => startGame(b.dataset.lang as Lang));
$('toMenu').addEventListener('click', showMenu);
$('hint').addEventListener('click', hint);
$('again').addEventListener('click', () => startGame(lang));
$('langBtn').addEventListener('click', showMenu);
$('scene').addEventListener('click', () => {
  if (game?.status === 'solved') nextWord();
});

window.addEventListener('keydown', (e) => {
  if (!$('play').classList.contains('show') || e.ctrlKey || e.metaKey || e.altKey) return;
  if ($('over').classList.contains('show')) {
    if (e.key === 'Enter') startGame(lang);
    return;
  }
  if (e.key === 'Enter' && game.status === 'solved') nextWord();
  else if (e.key.length === 1) press(e.key);
});

showMenu();
