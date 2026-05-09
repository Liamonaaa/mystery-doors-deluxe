const STORAGE_KEY = 'mysteryDoorsDeluxe.v1';
const START_COINS = 1000;

const state = {
  coins: START_COINS,
  level: 1,
  pot: 0,
  bet: 0,
  best: 0,
  muted: false,
};

const app = document.getElementById('app');
const coinsEl = document.getElementById('coins');
const levelEl = document.getElementById('level');
const bestEl = document.getElementById('best');
const muteBtn = document.getElementById('muteBtn');
const toastEl = document.getElementById('toast');
const particlesCanvas = document.getElementById('particles');

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.best = data.best || 0;
    state.muted = !!data.muted;
  } catch {}
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    best: state.best,
    muted: state.muted,
  }));
}

let audioCtx;
function audio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}
function beep(freq, dur = 0.1, type = 'sine', vol = 0.15) {
  if (state.muted) return;
  try {
    const ctx = audio();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {}
}
function sfxClick() { beep(600, 0.05, 'square', 0.08); }
function sfxWin() {
  beep(523.25, 0.12, 'sine', 0.18);
  setTimeout(() => beep(659.25, 0.12, 'sine', 0.18), 100);
  setTimeout(() => beep(783.99, 0.18, 'sine', 0.20), 200);
}
function sfxLose() {
  beep(220, 0.15, 'sawtooth', 0.18);
  setTimeout(() => beep(110, 0.30, 'sawtooth', 0.20), 120);
}
function sfxCash() {
  beep(880, 0.08, 'triangle', 0.18);
  setTimeout(() => beep(1175, 0.08, 'triangle', 0.18), 70);
  setTimeout(() => beep(1568, 0.16, 'triangle', 0.20), 140);
}

function fmt(n) { return Math.floor(n).toLocaleString('he-IL'); }

function flash(el, dir) {
  el.classList.remove('flash-up', 'flash-down');
  void el.offsetWidth;
  el.classList.add(dir === 'up' ? 'flash-up' : 'flash-down');
}

function tweenNumber(el, from, to, dur = 600) {
  const start = performance.now();
  function step(now) {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = fmt(from + (to - from) * eased);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = fmt(to);
  }
  requestAnimationFrame(step);
}

function setCoins(n, animate = true) {
  const prev = state.coins;
  state.coins = Math.max(0, n);
  if (animate) {
    tweenNumber(coinsEl, prev, state.coins);
    flash(coinsEl, state.coins > prev ? 'up' : 'down');
  } else {
    coinsEl.textContent = fmt(state.coins);
  }
  if (state.coins > state.best) {
    state.best = state.coins;
    bestEl.textContent = fmt(state.best);
    save();
  }
}

function setLevel(n) {
  state.level = n;
  levelEl.textContent = n;
}

function toast(msg, kind = '') {
  toastEl.textContent = msg;
  toastEl.className = 'toast show ' + kind;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

const ctx2d = particlesCanvas.getContext('2d');
let particles = [];
function resizeCanvas() {
  particlesCanvas.width = window.innerWidth;
  particlesCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function spawnConfetti(x, y, color = null, count = 40) {
  const colors = color ? [color] : ['#ffd24a', '#b14bff', '#5b8cff', '#2bd97e', '#ff9b3d'];
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 14 - 4,
      g: 0.45,
      size: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      life: 120,
    });
  }
}

function tickParticles() {
  ctx2d.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) {
    p.vy += p.g;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.life--;
    ctx2d.save();
    ctx2d.translate(p.x, p.y);
    ctx2d.rotate(p.rot);
    ctx2d.globalAlpha = Math.min(1, p.life / 60);
    ctx2d.fillStyle = p.color;
    ctx2d.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx2d.restore();
  }
  requestAnimationFrame(tickParticles);
}
tickParticles();

function levelConfig(lvl) {
  const doors = Math.min(3 + Math.floor((lvl - 1) / 2), 8);
  const traps = Math.min(1 + Math.floor((lvl - 1) / 4), Math.max(1, doors - 2));
  const safe = doors - traps;
  const multiplier = +((doors / safe) * (1 + lvl * 0.04)).toFixed(2);
  return { doors, traps, safe, multiplier };
}

function renderHome() {
  app.innerHTML = `
    <section class="screen hero">
      <h2 class="hero-title">בחר דלת.<br>שנה גורל.</h2>
      <p class="hero-sub">משחק הימורים מסתורי. כל שלב מוסיף דלתות, מוסיף מלכודות ומגדיל את הזכייה. תעצור בזמן או תפסיד הכול.</p>
      <button class="btn-primary" id="startBtn">התחל משחק</button>
      <div class="rules-card">
        <h3>איך משחקים?</h3>
        <ul>
          <li>אתה מתחיל עם <strong>${fmt(START_COINS)}</strong> מטבעות.</li>
          <li>בחר סכום הימור והתחל את הסיבוב.</li>
          <li>בכל שלב: בחר דלת אחת. דלת בטוחה = ההימור גדל לפי המכפיל. דלת מלכודת = הפסדת הכול.</li>
          <li>אחרי כל זכייה — לעלות שלב או לקחת את הקופה.</li>
          <li>השיא נשמר אוטומטית במכשיר שלך.</li>
        </ul>
      </div>
    </section>
  `;
  document.getElementById('startBtn').addEventListener('click', () => {
    sfxClick();
    if (state.coins <= 0) {
      setCoins(START_COINS);
      toast('נטענת מחדש עם ' + fmt(START_COINS) + ' מטבעות', 'good');
    }
    setLevel(1);
    state.pot = 0;
    renderBet();
  });
}

function renderBet() {
  const max = state.coins;
  app.innerHTML = `
    <section class="screen">
      <div class="bet-card">
        <h2>בחר הימור</h2>
        <p>יש לך ${fmt(max)} מטבעות. כמה מסכן?</p>
        <div class="bet-input-wrap">
          <input id="betInput" class="bet-input" type="number" min="1" max="${max}" value="${Math.max(1, Math.floor(max * 0.1))}" />
        </div>
        <div class="bet-shortcuts">
          <button class="chip" data-pct="0.10">10%</button>
          <button class="chip" data-pct="0.25">25%</button>
          <button class="chip" data-pct="0.50">50%</button>
          <button class="chip all" data-pct="1.00">הכול</button>
        </div>
        <div id="betError" class="bet-error"></div>
        <div class="bet-actions">
          <button class="btn-secondary" id="backBtn">חזרה</button>
          <button class="btn-primary" id="goBtn" style="font-size:18px;padding:14px 36px;">התחל סיבוב</button>
        </div>
      </div>
    </section>
  `;

  const input = document.getElementById('betInput');
  const errEl = document.getElementById('betError');

  document.querySelectorAll('.chip').forEach(c => {
    c.addEventListener('click', () => {
      sfxClick();
      const pct = parseFloat(c.dataset.pct);
      input.value = Math.max(1, Math.floor(max * pct));
    });
  });

  document.getElementById('backBtn').addEventListener('click', () => {
    sfxClick();
    renderHome();
  });

  document.getElementById('goBtn').addEventListener('click', () => {
    const v = parseInt(input.value, 10);
    if (!Number.isFinite(v) || v <= 0) {
      errEl.textContent = 'הכנס סכום הימור חוקי';
      return;
    }
    if (v > max) {
      errEl.textContent = 'אין לך מספיק מטבעות';
      return;
    }
    sfxClick();
    state.bet = v;
    state.pot = v;
    setCoins(state.coins - v);
    renderDoors();
  });

  input.focus();
  input.select();
}

function renderDoors() {
  const cfg = levelConfig(state.level);
  const trapSet = new Set();
  while (trapSet.size < cfg.traps) {
    trapSet.add(Math.floor(Math.random() * cfg.doors));
  }

  app.innerHTML = `
    <section class="screen">
      <div class="doors-header">
        <h2>שלב ${state.level}</h2>
        <p>${cfg.doors} דלתות · ${cfg.traps} מלכודת${cfg.traps > 1 ? 'ות' : ''} · מכפיל <span class="multi">×${cfg.multiplier}</span></p>
      </div>
      <div class="doors-grid" id="doorsGrid"></div>
      <div class="cashout-bar">
        <div class="pot">קופה נוכחית: <strong>${fmt(state.pot)}</strong></div>
        <button class="btn-secondary" id="cashBtn">קח את הקופה 💰</button>
        <button class="btn-secondary btn-danger" id="quitBtn">התחל מחדש</button>
      </div>
    </section>
  `;

  const grid = document.getElementById('doorsGrid');
  for (let i = 0; i < cfg.doors; i++) {
    const door = document.createElement('div');
    door.className = 'door';
    door.dataset.idx = i;
    door.innerHTML = `
      <span class="knob"></span>
      <span class="num">${i + 1}</span>
      <span class="reveal-icon"></span>
    `;
    door.addEventListener('click', () => onDoorPick(i, door, trapSet, cfg));
    grid.appendChild(door);
  }

  document.getElementById('cashBtn').addEventListener('click', () => {
    sfxCash();
    setCoins(state.coins + state.pot);
    spawnConfetti(window.innerWidth / 2, window.innerHeight / 2, '#ffd24a', 80);
    toast('הקופה לכיס: ' + fmt(state.pot) + ' 💰', 'good');
    state.pot = 0;
    setLevel(1);
    setTimeout(renderHome, 700);
  });

  document.getElementById('quitBtn').addEventListener('click', () => {
    if (confirm('להפסיק עכשיו? תאבד את הקופה הנוכחית (' + fmt(state.pot) + ').')) {
      sfxClick();
      state.pot = 0;
      setLevel(1);
      renderHome();
    }
  });
}

function onDoorPick(idx, doorEl, trapSet, cfg) {
  if (doorEl.classList.contains('revealed')) return;
  document.querySelectorAll('.door').forEach(d => {
    if (d !== doorEl) d.classList.add('dim');
  });

  const isTrap = trapSet.has(idx);
  doorEl.classList.add('revealed', isTrap ? 'lose' : 'win');
  doorEl.querySelector('.reveal-icon').textContent = isTrap ? '💀' : '💎';

  const rect = doorEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  setTimeout(() => {
    if (isTrap) {
      document.querySelectorAll('.door').forEach((d) => {
        if (d === doorEl) return;
        d.classList.remove('dim');
        d.classList.add('revealed');
        const wasTrap = trapSet.has(parseInt(d.dataset.idx, 10));
        d.classList.add(wasTrap ? 'lose' : 'win');
        d.querySelector('.reveal-icon').textContent = wasTrap ? '💀' : '💎';
      });
      sfxLose();
      const lostBet = state.bet;
      state.pot = 0;
      state.bet = 0;
      setTimeout(() => renderResult(false, lostBet), 1100);
    } else {
      sfxWin();
      spawnConfetti(cx, cy, null, 50);
      const newPot = Math.floor(state.pot * cfg.multiplier);
      const gain = newPot - state.pot;
      state.pot = newPot;
      toast('+' + fmt(gain) + ' (קופה: ' + fmt(state.pot) + ')', 'good');
      setTimeout(() => renderNextStep(), 900);
    }
  }, 600);
}

function renderNextStep() {
  const nextCfg = levelConfig(state.level + 1);
  app.innerHTML = `
    <section class="screen">
      <div class="result-card win">
        <div class="result-emoji">🎉</div>
        <div class="result-title">דלת נכונה!</div>
        <div class="result-sub">הקופה עכשיו</div>
        <div class="result-amount">${fmt(state.pot)}</div>
        <p style="color:var(--text-dim);margin-bottom:24px">
          השלב הבא: <strong style="color:var(--gold)">${nextCfg.doors}</strong> דלתות,
          <strong style="color:var(--danger)">${nextCfg.traps}</strong> מלכודת${nextCfg.traps > 1 ? 'ות' : ''},
          מכפיל <strong style="color:var(--good)">×${nextCfg.multiplier}</strong>.
        </p>
        <div class="result-actions">
          <button class="btn-primary" id="contBtn" style="font-size:18px;padding:14px 36px;">המשך לשלב ${state.level + 1}</button>
          <button class="btn-secondary" id="cashBtn2">קח את הקופה</button>
        </div>
      </div>
    </section>
  `;

  document.getElementById('contBtn').addEventListener('click', () => {
    sfxClick();
    setLevel(state.level + 1);
    renderDoors();
  });
  document.getElementById('cashBtn2').addEventListener('click', () => {
    sfxCash();
    setCoins(state.coins + state.pot);
    spawnConfetti(window.innerWidth / 2, window.innerHeight / 2, '#ffd24a', 100);
    toast('הקופה לכיס: ' + fmt(state.pot) + ' 💰', 'good');
    state.pot = 0;
    setLevel(1);
    setTimeout(renderHome, 700);
  });
}

function renderResult(won, amount) {
  if (won) {
    app.innerHTML = `
      <section class="screen">
        <div class="result-card win">
          <div class="result-emoji">🏆</div>
          <div class="result-title">זכית!</div>
          <div class="result-sub">לקחת לכיס</div>
          <div class="result-amount">${fmt(amount)}</div>
          <div class="result-actions">
            <button class="btn-primary" id="againBtn" style="font-size:18px;padding:14px 36px;">סיבוב נוסף</button>
            <button class="btn-secondary" id="homeBtn">לעמוד הראשי</button>
          </div>
        </div>
      </section>
    `;
  } else {
    const broke = state.coins <= 0;
    app.innerHTML = `
      <section class="screen">
        <div class="result-card lose">
          <div class="result-emoji">💀</div>
          <div class="result-title">פגעת במלכודת</div>
          <div class="result-sub">איבדת ${fmt(amount)} מטבעות</div>
          <div class="result-amount" style="color:var(--danger)">−${fmt(amount)}</div>
          ${broke ? `<p style="color:var(--text-dim);margin-bottom:24px">נגמרו לך המטבעות. נטען אותך מחדש עם ${fmt(START_COINS)}.</p>` : ''}
          <div class="result-actions">
            <button class="btn-primary" id="againBtn" style="font-size:18px;padding:14px 36px;">${broke ? 'התחל מחדש' : 'סיבוב נוסף'}</button>
            <button class="btn-secondary" id="homeBtn">לעמוד הראשי</button>
          </div>
        </div>
      </section>
    `;
    if (broke) setTimeout(() => setCoins(START_COINS), 600);
  }
  document.getElementById('againBtn').addEventListener('click', () => {
    sfxClick();
    setLevel(1);
    state.pot = 0;
    renderBet();
  });
  document.getElementById('homeBtn').addEventListener('click', () => {
    sfxClick();
    setLevel(1);
    state.pot = 0;
    renderHome();
  });
}

muteBtn.addEventListener('click', () => {
  state.muted = !state.muted;
  muteBtn.textContent = state.muted ? '🔇' : '🔊';
  save();
});

load();
muteBtn.textContent = state.muted ? '🔇' : '🔊';
setCoins(START_COINS, false);
bestEl.textContent = fmt(state.best);
renderHome();
