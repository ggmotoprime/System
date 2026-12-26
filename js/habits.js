// ══════════════════════════════════════════════
// HABITS.JS — Les habitudes se cochent directement dans l'app (plus de Notion)
// À charger APRÈS stats.js et AVANT app.js.
// Ce fichier remplace volontairement quelques fonctions de ui.js / engine.js :
// toDay, connect, refresh, renderTodayChips.
// ══════════════════════════════════════════════

const GAME_START = '2026-12-28';          // Lundi : début officiel du jeu (S1)
const HABIT_STORE_KEY = 'ht_habits';      // { 'AAAA-MM-JJ': { Sport:true, ... } }
let habitEditDate = null;                 // null = aujourd'hui, sinon jour passé modifié

// ── Dates (heure locale, plus de décalage UTC) ──
function habitIso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function toDay() { return habitIso(new Date()); }
function habitShift(dateStr, n) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return habitIso(d);
}

// ── Stockage des habitudes ──
function loadHabits() {
  try { return JSON.parse(localStorage.getItem(HABIT_STORE_KEY) || '{}'); } catch (e) { return {}; }
}
function saveHabits(obj) {
  localStorage.setItem(HABIT_STORE_KEY, JSON.stringify(obj));
}

// ── Remise à zéro unique au démarrage du jeu (archive de l'ancienne partie) ──
(function resetForNewGame() {
  try {
    if (toDay() < GAME_START || localStorage.getItem('ht_reset_2027')) return;
    const KEEP = ['ht_theme', 'ht_archive_2026', 'ht_reset_2027',
      'ht_bosses_v2', 'ht_skills_v2', 'ht_quests_v2', 'ht_csk_backup', 'ht_cq_backup'];
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) dump[k] = localStorage.getItem(k);
    }
    localStorage.setItem('ht_archive_2026', JSON.stringify(dump));
    Object.keys(dump).forEach(k => { if (!KEEP.includes(k)) localStorage.removeItem(k); });
    localStorage.setItem('ht_reset_2027', '1');
  } catch (e) {}
})();

// ── Construit allData : un jour pour chaque date depuis le départ jusqu'à aujourd'hui ──
function rebuildAllData() {
  const store = loadHabits();
  const today = toDay();
  const start = today < GAME_START ? today : GAME_START;   // avant le départ : mode essai (aujourd'hui seulement)
  const out = {};
  for (let d = new Date(start + 'T12:00:00'); habitIso(d) <= today; d.setDate(d.getDate() + 1)) {
    const s = habitIso(d);
    out[s] = {};
    HABITS.forEach(h => { out[s][h] = !!(store[s] && store[s][h]); });
  }
  allData = out;
}

// ── Remplace la connexion Notion : on démarre directement ──
function connect() {
  rebuildAllData();
  document.getElementById('config-panel').style.display = 'none';
  document.getElementById('loading').style.display = 'none';
  showDash();
}

function refresh() {
  rebuildAllData();
  renderToday();
  renderBoss(toDay());
  renderQuests(toDay());
}

// ── Cocher / décocher une habitude ──
function toggleHabit(date, h) {
  const store = loadHabits();
  if (!store[date]) store[date] = {};
  store[date][h] = !store[date][h];
  saveHabits(store);
  rebuildAllData();
  renderToday();
  try { checkAwakening(); } catch (e) {}
}

// ── Affichage des habitudes du jour (cliquables) ──
function renderTodayChips(t) {
  const el = document.getElementById('today-chips');
  const trial = t < GAME_START;
  const date = (!trial && habitEditDate) ? habitEditDate : t;
  const d = allData[date] || {};
  let html = '';

  if (trial) {
    html += '<div class="hday-note">Mode essai : le jeu démarre le 28 décembre. Ce que tu coches avant n\'est pas conservé.</div>';
  } else {
    const days = [[t, 'Aujourd\'hui'], [habitShift(t, -1), 'Hier'], [habitShift(t, -2), 'Avant-hier']]
      .filter(x => x[0] >= GAME_START);
    if (days.length > 1) {
      html += '<div class="hday-strip">' + days.map(x =>
        '<button type="button" class="hday-btn' + (x[0] === date ? ' on' : '') + '" data-date="' + x[0] + '">' + x[1] + '</button>'
      ).join('') + '</div>';
    }
  }

  html += HABITS.map((h, i) => {
    const done = d[h] === true;
    const c = COLORS[i];
    return '<div class="habit-chip tappable' + (done ? ' done' : '') + '" role="button" aria-pressed="' + done + '" data-h="' + h + '" style="' +
      (done ? 'border-color:' + c + '30;background:' + c + '08;' : '') + '">' +
      '<div class="h-dot" style="' + (done ? 'background:' + c + ';border-color:transparent;' : 'border-color:' + c + '50;') + '"></div>' +
      '<span style="' + (done ? 'color:' + c + ';font-weight:600;font-size:.73rem;' : '') + '">' + h + '</span></div>';
  }).join('');

  el.innerHTML = html;

  el.querySelectorAll('.hday-btn').forEach(b => {
    b.addEventListener('click', () => {
      habitEditDate = (b.dataset.date === t) ? null : b.dataset.date;
      renderTodayChips(t);
    });
  });
  el.querySelectorAll('.habit-chip').forEach(c => {
    c.addEventListener('click', () => toggleHabit(date, c.dataset.h));
  });
}

// ── Petit style pour les zones tactiles ──
if (typeof document !== 'undefined') {
  const st = document.createElement('style');
  st.textContent =
    '.habit-chip.tappable{cursor:pointer;min-height:44px;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;transition:transform .08s}' +
    '.habit-chip.tappable:active{transform:scale(.97)}' +
    '.hday-strip{display:flex;gap:6px;grid-column:1/-1;flex-basis:100%;width:100%;margin-bottom:2px}' +
    '.hday-btn{flex:1;font:inherit;font-size:.72rem;padding:.5rem;border-radius:8px;border:1px solid var(--border);background:var(--surface2);color:var(--text2);cursor:pointer;min-height:40px}' +
    '.hday-btn.on{border-color:var(--accent);color:var(--accent);background:rgba(58,168,255,.08)}' +
    '.hday-note{grid-column:1/-1;flex-basis:100%;width:100%;font-size:.72rem;color:var(--muted);padding:.2rem 0 .4rem}' +
    '#logout-btn{display:none}' +
    '@media (prefers-reduced-motion:reduce){.habit-chip.tappable{transition:none}}';
  document.head.appendChild(st);
}
