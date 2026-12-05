import './style.css';
import { Game, MAX_BALLOONS, baseLetter } from './core/game.ts';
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
    how: 'Wrong letters pop a balloon. Solve a word to get 2 back.',
  },
  es: {
    tagline: '¡Adiviná la palabra antes de que exploten todos tus globos!',
    choose: 'Elegí tu idioma',
    best: 'Récord',
    streak: 'Racha',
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
    how: 'Cada letra equivocada revienta un globo. Resolvé una palabra y recuperás 2.',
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
  streak: number;
  score: number;
}

function loadBest(l: Lang): Best {
  try {
    return { streak: 0, score: 0, ...JSON.parse(localStorage.getItem(BEST_KEY(l)) ?? '{}') };
  } catch {
    return { streak: 0, score: 0 };
  }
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
      <div class="stat"><span id="lStreak"></span><b id="streak">0</b></div>
      <div class="stat"><span id="lScore"></span><b id="score">0</b></div>
    </header>
    <div class="scene" id="scene">
      <svg viewBox="0 0 320 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
        <defs>
          <radialGradient id="shine" cx="35%" cy="30%" r="60%">
            <stop offset="0" stop-color="#fff" stop-opacity="0.55" />
            <stop offset="1" stop-color="#fff" stop-opacity="0" />
          </radialGradient>
        </defs>
        <g class="stars">${Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 73) % 320}" cy="${(i * 41) % 170}" r="${i % 3 ? 1 : 1.6}" />`).join('')}</g>
        <g class="cloud c1"><ellipse cx="40" cy="60" rx="34" ry="12"/><ellipse cx="62" cy="52" rx="20" ry="12"/></g>
        <g class="cloud c2"><ellipse cx="260" cy="150" rx="40" ry="13"/><ellipse cx="240" cy="142" rx="22" ry="12"/></g>
        <path class="hill" d="M0 280 Q80 262 160 272 T320 268 V300 H0 Z" />
        <g id="rig">
          <g id="balloons"></g>
          <g id="kid">
            <path class="leg" d="M154 268 q-2 14 -6 20" /><path class="leg" d="M166 268 q2 14 6 20" />
            <path class="arm" d="M166 246 Q170 222 ${HAND[0]} ${HAND[1] + 2}" />
            <path class="arm" d="M150 248 Q138 256 136 266" />
            <rect class="body" x="146" y="242" width="28" height="30" rx="11" />
            <circle class="head" cx="160" cy="226" r="17" />
            <path class="hair" d="M143 224 Q146 205 162 207 Q178 208 177 224 Q170 214 160 216 Q150 214 143 224 Z" />
            <g id="face">
              <circle class="eye" cx="154" cy="227" r="2.4" /><circle class="eye" cx="166" cy="227" r="2.4" />
              <path id="mouth" class="mouth" d="M155 234 Q160 238 165 234" />
              <circle class="blush" cx="150" cy="233" r="2.6" /><circle class="blush" cx="170" cy="233" r="2.6" />
            </g>
            <circle class="hand" cx="${HAND[0]}" cy="${HAND[1]}" r="3.6" />
          </g>
        </g>
      </svg>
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
  g.innerHTML = '';
  // draw back to front: strings first, then balloons from top to bottom
  SPOTS.forEach(([x, y], i) => {
    const b = document.createElementNS(svgNS, 'g');
    b.setAttribute('class', 'balloon');
    b.id = `b${i}`;
    const c = COLORS[i];
    b.innerHTML = `
      <path class="string" d="M${x} ${y + 31} Q${(x + HAND[0]) / 2 + (x < HAND[0] ? 8 : -8)} ${(y + HAND[1]) / 2 + 10} ${HAND[0]} ${HAND[1]}" />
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
    const b = $(`b${i}`);
    const want = i < game.balloons;
    const has = !b.classList.contains('gone');
    if (want && !has) {
      b.classList.remove('gone', 'pop');
      if (animate) {
        b.classList.remove('inflate');
        void b.getBoundingClientRect();
        b.classList.add('inflate');
      }
    } else if (!want && has) {
      if (animate) {
        b.classList.remove('inflate');
        b.classList.add('pop');
        setTimeout(() => b.classList.add('gone'), 380);
      } else b.classList.add('gone');
    }
  }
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
  $('streak').textContent = String(game.streak);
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
  // guess() just changed the status, so read it fresh
  const status = game.status as Game['status'];
  if (status === 'solved') {
    const words = T[lang].nice;
    toast(game.misses === 0 ? `${T[lang].perfect} +${game.lastPoints}` : `${words[game.streak % words.length]} +${game.lastPoints}`, game.misses === 0 ? 'gold' : '');
    navigator.vibrate?.([20, 40, 20]);
    advanceTimer = window.setTimeout(nextWord, 1300);
  } else if (status === 'over') {
    $('rig').classList.add('fall');
    navigator.vibrate?.([60, 40, 120]);
    setTimeout(showOver, 1400);
  }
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
  $('lStreak').textContent = t.streak;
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
  if (isBest) localStorage.setItem(BEST_KEY(lang), JSON.stringify({ streak: game.streak, score: game.score }));
  $('overTitle').textContent = t.over;
  $('was').textContent = t.theWord;
  $('reveal').innerHTML = [...game.word]
    .map((ch) => `<span class="${game.tried.has(baseLetter(ch)) ? '' : 'missed'}">${ch}</span>`)
    .join('');
  $('stats').innerHTML = `
    <div><b>${game.streak}</b><span>${t.words}</span></div>
    <div><b>${game.score}</b><span>${t.score}</span></div>
    <div><b>${Math.max(best.streak, game.streak)}</b><span>${t.bestRun}</span></div>`;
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
    $(`best-${l}`).textContent = b.streak > 0 ? `${T[l].best}: ${b.streak} ${T[l].words}` : T[l].how;
    document.querySelector(`.lang[data-lang="${l}"]`)!.classList.toggle('last', l === lang);
  }
  showScreen('menu');
}

for (const b of document.querySelectorAll<HTMLButtonElement>('.lang')) b.addEventListener('click', () => startGame(b.dataset.lang as Lang));
$('toMenu').addEventListener('click', showMenu);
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
