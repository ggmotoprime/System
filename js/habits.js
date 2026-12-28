// ══════════════════════════════════════════════
// HABITS.JS — Les habitudes se cochent directement dans l'app (plus de Notion)
// À charger APRÈS stats.js et AVANT app.js.
// Ce fichier remplace volontairement quelques fonctions de ui.js / engine.js :
// toDay, connect, refresh, renderTodayChips.
// ══════════════════════════════════════════════

const GAME_START = '2027-01-01';          // Vendredi 1er janvier 2027 : début officiel du jeu
// Le boss de la semaine 1 est actif dès le lundi 28 décembre (début de cette semaine) : voir habitBossStart()
const HABIT_STORE_KEY = 'ht_habits';      // { 'AAAA-MM-JJ': { Sport:true, ... } }
let habitEditDate = null;                 // null = aujourd'hui, sinon jour passé modifié

// ── Dates (heure locale, plus de décalage UTC) ──
function habitIso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function toDay() { return habitIso(new Date()); }
function habitDateLabel(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const day = d.getDate() === 1 ? '1er' : String(d.getDate());
  return day + ' ' + d.toLocaleDateString('fr-FR', { month: 'long' });
}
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
    if (toDay() < GAME_START || localStorage.getItem('ht_reset_2027b')) return;
    const KEEP = ['ht_theme', 'ht_archive_2026', 'ht_archive_depart', 'ht_reset_2027', 'ht_reset_2027b',
      'ht_bosses_v2', 'ht_skills_v2', 'ht_quests_v2', 'ht_csk_backup', 'ht_cq_backup',
      'ht_sync_pass', 'ht_sync_ts'];
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf('ht_archive') !== 0) dump[k] = localStorage.getItem(k);
    }
    // l'ancienne archive (partie de 2026) n'est jamais écrasée
    localStorage.setItem(localStorage.getItem('ht_archive_2026') ? 'ht_archive_depart' : 'ht_archive_2026', JSON.stringify(dump));
    // le boss de la semaine 1 peut être commencé avant le départ : on garde sa progression
    let keepBoss = null;
    try { const b = JSON.parse(dump.ht_boss || '{}'); if (b.w1_2027) keepBoss = { w1_2027: b.w1_2027 }; } catch (e) {}
    Object.keys(dump).forEach(k => { if (!KEEP.includes(k)) localStorage.removeItem(k); });
    if (keepBoss) localStorage.setItem('ht_boss', JSON.stringify(keepBoss));
    localStorage.setItem('ht_reset_2027', '1');
    localStorage.setItem('ht_reset_2027b', '1');
    if (localStorage.getItem('ht_sync_pass')) localStorage.setItem('ht_sync_dirty', '1');   // la remise à zéro sera envoyée à la synchro
  } catch (e) {}
})();

// ── Construit allData : un jour pour chaque date depuis le départ jusqu'à aujourd'hui ──
function rebuildAllData() {
  const store = loadHabits();
  const today = toDay();
  const start = today < GAME_START ? today : GAME_START;   // avant le départ : mode essai (aujourd'hui seulement)
  const sp = loadSport();
  const co = loadCoran();
  const out = {};
  for (let d = new Date(start + 'T12:00:00'); habitIso(d) <= today; d.setDate(d.getDate() + 1)) {
    const s = habitIso(d);
    out[s] = {};
    HABITS.forEach(h => { out[s][h] = !!(store[s] && store[s][h]); });
    out[s]['Sport'] = sportCounts(s, sp);      // Sport : séance, ou repos (2 max par semaine)
    out[s]['Coran'] = (co[s] || 0) >= 1;       // Coran : au moins 1 juzz lu
    if (typeof journalDerived === 'function') journalDerived(s, out[s]);   // Skill et Chess : carnet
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

// ══════════════════════════════════════════════
// CORAN — 1 juzz par jour, le juzz du jour s'enchaîne de 1 à 30
// ══════════════════════════════════════════════
const CORAN_STORE_KEY = 'ht_coran';   // { 'AAAA-MM-JJ': nombre de juzz lus ce jour-là }
let coranModalDate = null;

function loadCoran() {
  try { return JSON.parse(localStorage.getItem(CORAN_STORE_KEY) || '{}'); } catch (e) { return {}; }
}
function coranCount(dateStr) { return loadCoran()[dateStr] || 0; }
// Nombre de juzz lus avant ce jour (sert à savoir quel juzz vient ensuite)
function coranBefore(dateStr) {
  const st = loadCoran();
  return Object.keys(st).reduce((a, d) => a + (d < dateStr ? (st[d] || 0) : 0), 0);
}
function coranTotal() {
  const st = loadCoran();
  return Object.keys(st).reduce((a, d) => a + (st[d] || 0), 0);
}
// Texte du juzz du jour : "14" ou "14–15" si plusieurs juzz lus
function coranLabel(dateStr) {
  const before = coranBefore(dateStr), n = Math.max(1, coranCount(dateStr));
  const first = (before % 30) + 1, last = ((before + n - 1) % 30) + 1;
  return n === 1 || first === last ? String(first) : first + '–' + last;
}
function setCoran(dateStr, n) {
  n = Math.max(0, Math.min(30, Math.round(n)));
  const st = loadCoran();
  if (n > 0) st[dateStr] = n; else delete st[dateStr];
  localStorage.setItem(CORAN_STORE_KEY, JSON.stringify(st));
  rebuildAllData();
  renderToday();
  updateCoranModal();
  try { checkAwakening(); } catch (e) {}
}

function openCoranModal(dateStr) {
  coranModalDate = dateStr;
  let ov = document.getElementById('co-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'co-overlay';
    ov.className = 'pu-overlay';
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) closeCoranModal(); });
  }
  ov.style.display = 'flex';
  updateCoranModal();
}
function closeCoranModal() {
  const ov = document.getElementById('co-overlay');
  if (ov) ov.style.display = 'none';
  coranModalDate = null;
}
function updateCoranModal() {
  const ov = document.getElementById('co-overlay');
  if (!ov || !coranModalDate) return;
  const date = coranModalDate, n = coranCount(date), total = coranTotal();
  const dayLbl = date === toDay() ? 'aujourd\'hui' : new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const khatmas = Math.floor(total / 30), reste = total % 30;
  ov.innerHTML =
    '<div class="pu-panel">' +
      '<div class="pu-head"><span>Coran · ' + dayLbl + '</span><button type="button" class="pu-x" data-co="close" aria-label="Fermer">×</button></div>' +
      '<div class="pu-sub">' + (n > 0 ? 'Juzz lu' + (n > 1 ? 's' : '') + ' ce jour : ' + coranLabel(date) : 'Juzz du jour : ' + ((coranBefore(date) % 30) + 1)) + '</div>' +
      '<div class="pu-count' + (n >= 1 ? ' ok' : '') + '">' + n + '<small> juzz</small></div>' +
      '<div class="pu-btns">' +
        '<button type="button" class="pu-b" data-co-add="1">+1 juzz</button>' +
        '<button type="button" class="pu-b sec" data-co-add="-1">−1</button>' +
      '</div>' +
      '<div class="pu-btns"><button type="button" class="pu-b sec" data-co-add="reset">Rien lu (effacer)</button></div>' +
      '<div class="pu-foot">Total : ' + total + ' juzz · ' + khatmas + ' lecture' + (khatmas > 1 ? 's' : '') + ' complète' + (khatmas > 1 ? 's' : '') + ' · prochain cycle ' + reste + '/30</div>' +
    '</div>';
  ov.querySelectorAll('[data-co-add]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.coAdd;
    if (v === 'reset') { setCoran(date, 0); closeCoranModal(); }
    else setCoran(date, coranCount(date) + parseInt(v, 10));
  }));
  ov.querySelectorAll('[data-co="close"]').forEach(b => b.addEventListener('click', closeCoranModal));
}

// ══════════════════════════════════════════════
// SPORT — 3 états : séance / repos / rien (5 séances par semaine, 2 repos qui valident)
// ══════════════════════════════════════════════
const SPORT_TARGET = 5;            // séances visées par semaine
const SPORT_MAX_REST = 2;          // repos qui valident la journée, par semaine (lundi → dimanche)
const SPORT_STORE_KEY = 'ht_sport';   // { 'AAAA-MM-JJ': 'seance' | 'repos' }
let sportModalDate = null;

function habitWeekStart(dateStr) {
  const d = new Date(dateStr + 'T12:00:00'), dow = d.getDay();
  d.setDate(d.getDate() - (dow === 0 ? 6 : dow - 1));
  return habitIso(d);
}
function loadSport() {
  try { return JSON.parse(localStorage.getItem(SPORT_STORE_KEY) || '{}'); } catch (e) { return {}; }
}
// Nombre de repos pris cette semaine AVANT ce jour
function sportRestsBefore(dateStr, sp) {
  let n = 0;
  for (let d = habitWeekStart(dateStr); d < dateStr; d = habitShift(d, 1)) { if (sp[d] === 'repos') n++; }
  return n;
}
// La journée Sport est-elle validée ?
function sportCounts(dateStr, sp) {
  const st = (sp || loadSport())[dateStr];
  if (st === 'seance') return true;
  if (st === 'repos') return sportRestsBefore(dateStr, sp || loadSport()) < SPORT_MAX_REST;
  return false;
}
// Bilan de la semaine qui contient ce jour
function sportStateOf(dateStr) { return loadSport()[dateStr] || null; }
function sportWeekStats(dateStr) {
  const sp = loadSport();
  let seances = 0, repos = 0;
  const mon = habitWeekStart(dateStr);
  for (let i = 0; i < 7; i++) {
    const st = sp[habitShift(mon, i)];
    if (st === 'seance') seances++;
    else if (st === 'repos') repos++;
  }
  return { seances: seances, repos: repos };
}
function setSport(dateStr, state) {
  const sp = loadSport();
  if (state) sp[dateStr] = state; else delete sp[dateStr];
  localStorage.setItem(SPORT_STORE_KEY, JSON.stringify(sp));
  rebuildAllData();
  renderToday();
  updateSportModal();
  try { checkAwakening(); } catch (e) {}
}

function openSportModal(dateStr) {
  sportModalDate = dateStr;
  let ov = document.getElementById('sp-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'sp-overlay';
    ov.className = 'pu-overlay';
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) closeSportModal(); });
  }
  ov.style.display = 'flex';
  updateSportModal();
}
function closeSportModal() {
  const ov = document.getElementById('sp-overlay');
  if (ov) ov.style.display = 'none';
  sportModalDate = null;
}
function updateSportModal() {
  const ov = document.getElementById('sp-overlay');
  if (!ov || !sportModalDate) return;
  const date = sportModalDate, st = loadSport()[date] || null, wk = sportWeekStats(date);
  const dayLbl = date === toDay() ? 'aujourd\'hui' : new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  let note = '';
  if (st === 'repos' && !sportCounts(date)) note = '<div class="pu-warn">Repos n°' + (sportRestsBefore(date, loadSport()) + 1) + ' de la semaine : il ne valide pas la journée (' + SPORT_MAX_REST + ' maximum).</div>';
  ov.innerHTML =
    '<div class="pu-panel">' +
      '<div class="pu-head"><span>Sport · ' + dayLbl + '</span><button type="button" class="pu-x" data-sp="close" aria-label="Fermer">×</button></div>' +
      '<div class="pu-sub">Cette semaine : ' + wk.seances + '/' + SPORT_TARGET + ' séances · ' + wk.repos + '/' + SPORT_MAX_REST + ' repos</div>' +
      '<div class="pu-btns col">' +
        '<button type="button" class="pu-b' + (st === 'seance' ? ' on' : '') + '" data-state="seance">💪 Séance faite</button>' +
        '<button type="button" class="pu-b' + (st === 'repos' ? ' on' : '') + '" data-state="repos">😴 Jour de repos</button>' +
        '<button type="button" class="pu-b sec" data-state="">Rien (effacer)</button>' +
      '</div>' + note +
    '</div>';
  ov.querySelectorAll('[data-state]').forEach(b => b.addEventListener('click', () => {
    setSport(date, b.dataset.state || null);
    closeSportModal();
  }));
  ov.querySelectorAll('[data-sp="close"]').forEach(b => b.addEventListener('click', closeSportModal));
}

// ══════════════════════════════════════════════
// PULL UP — objectif qui monte chaque semaine, avec décharge
// ══════════════════════════════════════════════
const PULLUP_BASE = 7;              // objectif de la semaine 1 (ton max actuel)
const PULLUP_STEP = 1;              // +1 par semaine
const PULLUP_DELOAD_EVERY = 4;      // semaine de décharge toutes les 4 semaines
const PULLUP_DELOAD_FACTOR = 0.75;  // objectif réduit à 75 % cette semaine-là
const PULLUP_STORE_KEY = 'ht_pullups';   // { 'AAAA-MM-JJ': nombre }
let pullupModalDate = null;

function pullupWeek(dateStr) {
  const start = new Date(habitWeekStart(GAME_START) + 'T12:00:00'), d = new Date(dateStr + 'T12:00:00');   // lundi 28 décembre = début de la semaine 1
  const days = Math.round((d - start) / 86400000);
  return Math.max(1, Math.floor(days / 7) + 1);
}
function pullupIsDeload(dateStr) { return pullupWeek(dateStr) % PULLUP_DELOAD_EVERY === 0; }
function pullupTarget(dateStr) {
  const w = pullupWeek(dateStr);
  const full = PULLUP_BASE + (w - 1) * PULLUP_STEP;
  return pullupIsDeload(dateStr) ? Math.round(full * PULLUP_DELOAD_FACTOR) : full;
}
function loadPullups() {
  try { return JSON.parse(localStorage.getItem(PULLUP_STORE_KEY) || '{}'); } catch (e) { return {}; }
}
function pullupCount(dateStr) { return loadPullups()[dateStr] || 0; }
function pullupTotal() { return Object.values(loadPullups()).reduce((a, n) => a + (n || 0), 0); }

// Enregistre le nombre de tractions du jour et coche l'habitude si l'objectif est atteint
function setPullups(dateStr, n) {
  n = Math.max(0, Math.min(999, Math.round(n)));
  const pu = loadPullups();
  if (n > 0) pu[dateStr] = n; else delete pu[dateStr];
  localStorage.setItem(PULLUP_STORE_KEY, JSON.stringify(pu));
  const store = loadHabits();
  if (!store[dateStr]) store[dateStr] = {};
  store[dateStr]['Pull up'] = n >= pullupTarget(dateStr);
  saveHabits(store);
  rebuildAllData();
  renderToday();
  updatePullupModal();
  try { checkAwakening(); } catch (e) {}
}

function openPullupModal(dateStr) {
  pullupModalDate = dateStr;
  let ov = document.getElementById('pu-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'pu-overlay';
    ov.className = 'pu-overlay';
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) closePullupModal(); });
  }
  ov.style.display = 'flex';
  updatePullupModal();
}
function closePullupModal() {
  const ov = document.getElementById('pu-overlay');
  if (ov) ov.style.display = 'none';
  pullupModalDate = null;
}
function updatePullupModal() {
  const ov = document.getElementById('pu-overlay');
  if (!ov || !pullupModalDate) return;
  const date = pullupModalDate, n = pullupCount(date), t = pullupTarget(date), w = pullupWeek(date);
  const pct = Math.min(100, Math.round(n / t * 100));
  const reached = n >= t;
  const dayLbl = date === toDay() ? 'aujourd\'hui' : new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  ov.innerHTML =
    '<div class="pu-panel">' +
      '<div class="pu-head"><span>Pull up · ' + dayLbl + '</span><button type="button" class="pu-x" data-pu="close" aria-label="Fermer">×</button></div>' +
      '<div class="pu-sub">Semaine ' + w + ' · objectif ' + t + ' par jour' + (pullupIsDeload(date) ? ' · semaine de décharge' : '') + '</div>' +
      '<div class="pu-count' + (reached ? ' ok' : '') + '">' + n + '<small> / ' + t + '</small></div>' +
      '<div class="pu-bar"><div class="pu-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="pu-btns">' +
        '<button type="button" class="pu-b" data-add="1">+1</button>' +
        '<button type="button" class="pu-b" data-add="5">+5</button>' +
        '<button type="button" class="pu-b" data-add="10">+10</button>' +
      '</div>' +
      '<div class="pu-btns">' +
        '<button type="button" class="pu-b sec" data-add="-1">−1</button>' +
        '<button type="button" class="pu-b ok" data-pu="done">✅ Objectif fait (' + t + ')</button>' +
      '</div>' +
      '<div class="pu-foot">Total depuis le début : ' + pullupTotal() + ' tractions</div>' +
    '</div>';
  ov.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => setPullups(date, pullupCount(date) + parseInt(b.dataset.add, 10))));
  ov.querySelectorAll('[data-pu="done"]').forEach(b => b.addEventListener('click', () => { setPullups(date, Math.max(pullupCount(date), t)); closePullupModal(); }));
  ov.querySelectorAll('[data-pu="close"]').forEach(b => b.addEventListener('click', closePullupModal));
}

// ── Affichage des habitudes du jour (cliquables) ──
function renderTodayChips(t) {
  const el = document.getElementById('today-chips');
  const trial = t < GAME_START;
  const date = (!trial && habitEditDate) ? habitEditDate : t;
  const d = allData[date] || {};
  let html = '';

  if (trial) {
    html += '<div class="hday-note">Mode essai : le jeu démarre le ' + habitDateLabel(GAME_START) + '. Ce que tu coches avant n\'est pas conservé.</div>';
  } else {
    const days = [[t, 'Aujourd\'hui'], [habitShift(t, -1), 'Hier'], [habitShift(t, -2), 'Avant-hier']]
      .filter(x => x[0] >= GAME_START);
    // un jour plus ancien choisi depuis « Ma semaine » : on l'ajoute au sélecteur
    if (habitEditDate && habitEditDate >= GAME_START && habitEditDate < t && !days.some(x => x[0] === habitEditDate)) {
      days.push([habitEditDate, new Date(habitEditDate + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })]);
    }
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
      '<span style="' + (done ? 'color:' + c + ';font-weight:600;font-size:.73rem;' : '') + '">' + h +
      (h === 'Pull up' ? ' <small style="opacity:.75;font-weight:500">' + pullupCount(date) + '/' + pullupTarget(date) + '</small>' : '') +
      (typeof habitChipExtra === 'function' ? habitChipExtra(h, date) : '') +
      (h === 'Coran' ? ' <small style="opacity:.75;font-weight:500">juzz ' + coranLabel(date) + '</small>' : '') +
      (h === 'Sport' ? ' <small style="opacity:.75;font-weight:500">' + (sportStateOf(date) === 'repos' ? '😴 ' : '') + sportWeekStats(date).seances + '/' + SPORT_TARGET + '</small>' : '') + '</span></div>';
  }).join('');

  el.innerHTML = html;

  el.querySelectorAll('.hday-btn').forEach(b => {
    b.addEventListener('click', () => {
      habitEditDate = (b.dataset.date === t) ? null : b.dataset.date;
      renderTodayChips(t);
    });
  });
  el.querySelectorAll('.habit-chip').forEach(c => {
    c.addEventListener('click', () => {
      if (c.dataset.h === 'Pull up') openPullupModal(date);
      else if (c.dataset.h === 'Sport') openSportModal(date);
      else if (c.dataset.h === 'Coran') { if (coranCount(date) === 0) setCoran(date, 1); else openCoranModal(date); }
      else if (typeof habitSpecialClick === 'function' && habitSpecialClick(c.dataset.h, date)) { /* Skill, Chess : fenêtre du carnet */ }
      else toggleHabit(date, c.dataset.h);
    });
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
    '.pu-overlay{position:fixed;inset:0;z-index:950;background:rgba(0,0,0,.65);display:none;align-items:flex-end;justify-content:center;padding:0}' +
    '@media (min-width:600px){.pu-overlay{align-items:center}}' +
    '.pu-panel{width:100%;max-width:420px;background:var(--surface);border:1px solid var(--border2);border-radius:16px 16px 0 0;padding:1.1rem 1.1rem calc(1.1rem + env(safe-area-inset-bottom,0px));color:var(--text)}' +
    '@media (min-width:600px){.pu-panel{border-radius:14px}}' +
    '.pu-head{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:.95rem;text-transform:capitalize}' +
    '.pu-x{background:none;border:none;color:var(--text2);font-size:1.6rem;line-height:1;cursor:pointer;min-width:44px;min-height:44px}' +
    '.pu-sub{font-size:.74rem;color:var(--text2);margin:.1rem 0 .6rem}' +
    '.pu-count{font-size:3rem;font-weight:700;text-align:center;line-height:1.1;font-family:\'DM Mono\',monospace}' +
    '.pu-count small{font-size:1.1rem;font-weight:500;color:var(--text2)}' +
    '.pu-count.ok{color:var(--green,#22c55e)}' +
    '.pu-bar{height:8px;border-radius:6px;background:var(--surface3,#222);overflow:hidden;margin:.6rem 0 .9rem}' +
    '.pu-fill{height:100%;background:var(--accent);transition:width .2s}' +
    '.pu-btns{display:flex;gap:8px;margin-bottom:8px}' +
    '.pu-b{flex:1;min-height:52px;font:inherit;font-size:1.05rem;font-weight:600;border-radius:12px;border:1px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.pu-b:active{transform:scale(.97)}' +
    '.pu-b.sec{flex:0 0 28%;color:var(--text2)}' +
    '.pu-b.ok{border-color:rgba(34,197,94,.5);color:#22c55e;background:rgba(34,197,94,.08)}' +
    '.pu-foot{text-align:center;font-size:.72rem;color:var(--muted);margin-top:.5rem}' +
    '.pu-btns.col{flex-direction:column}' +
    '.pu-b.on{border-color:var(--accent);color:var(--accent);background:rgba(58,168,255,.1)}' +
    '.pu-warn{font-size:.74rem;color:#f59e0b;margin-top:.4rem;text-align:center}' +
    '@media (prefers-reduced-motion:reduce){.habit-chip.tappable{transition:none}}';
  document.head.appendChild(st);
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
    // un jour plus ancien choisi depuis « Ma semaine » : on l'ajoute au sélecteur
    if (habitEditDate && habitEditDate >= GAME_START && habitEditDate < t && !days.some(x => x[0] === habitEditDate)) {
      days.push([habitEditDate, new Date(habitEditDate + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })]);
    }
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
      '<span style="' + (done ? 'color:' + c + ';font-weight:600;font-size:.73rem;' : '') + '">' + h +
      (h === 'Pull up' ? ' <small style="opacity:.75;font-weight:500">' + pullupCount(date) + '/' + pullupTarget(date) + '</small>' : '') +
      (typeof habitChipExtra === 'function' ? habitChipExtra(h, date) : '') +
      (h === 'Coran' ? ' <small style="opacity:.75;font-weight:500">juzz ' + coranLabel(date) + '</small>' : '') +
      (h === 'Sport' ? ' <small style="opacity:.75;font-weight:500">' + (sportStateOf(date) === 'repos' ? '😴 ' : '') + sportWeekStats(date).seances + '/' + SPORT_TARGET + '</small>' : '') + '</span></div>';
  }).join('');

  el.innerHTML = html;

  el.querySelectorAll('.hday-btn').forEach(b => {
    b.addEventListener('click', () => {
      habitEditDate = (b.dataset.date === t) ? null : b.dataset.date;
      renderTodayChips(t);
    });
  });
  el.querySelectorAll('.habit-chip').forEach(c => {
    c.addEventListener('click', () => {
      if (c.dataset.h === 'Pull up') openPullupModal(date);
      else if (c.dataset.h === 'Sport') openSportModal(date);
      else if (c.dataset.h === 'Coran') { if (coranCount(date) === 0) setCoran(date, 1); else openCoranModal(date); }
      else if (typeof habitSpecialClick === 'function' && habitSpecialClick(c.dataset.h, date)) { /* Skill, Chess : fenêtre du carnet */ }
      else toggleHabit(date, c.dataset.h);
    });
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
    '.pu-overlay{position:fixed;inset:0;z-index:950;background:rgba(0,0,0,.65);display:none;align-items:flex-end;justify-content:center;padding:0}' +
    '@media (min-width:600px){.pu-overlay{align-items:center}}' +
    '.pu-panel{width:100%;max-width:420px;background:var(--surface);border:1px solid var(--border2);border-radius:16px 16px 0 0;padding:1.1rem 1.1rem calc(1.1rem + env(safe-area-inset-bottom,0px));color:var(--text)}' +
    '@media (min-width:600px){.pu-panel{border-radius:14px}}' +
    '.pu-head{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:.95rem;text-transform:capitalize}' +
    '.pu-x{background:none;border:none;color:var(--text2);font-size:1.6rem;line-height:1;cursor:pointer;min-width:44px;min-height:44px}' +
    '.pu-sub{font-size:.74rem;color:var(--text2);margin:.1rem 0 .6rem}' +
    '.pu-count{font-size:3rem;font-weight:700;text-align:center;line-height:1.1;font-family:\'DM Mono\',monospace}' +
    '.pu-count small{font-size:1.1rem;font-weight:500;color:var(--text2)}' +
    '.pu-count.ok{color:var(--green,#22c55e)}' +
    '.pu-bar{height:8px;border-radius:6px;background:var(--surface3,#222);overflow:hidden;margin:.6rem 0 .9rem}' +
    '.pu-fill{height:100%;background:var(--accent);transition:width .2s}' +
    '.pu-btns{display:flex;gap:8px;margin-bottom:8px}' +
    '.pu-b{flex:1;min-height:52px;font:inherit;font-size:1.05rem;font-weight:600;border-radius:12px;border:1px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.pu-b:active{transform:scale(.97)}' +
    '.pu-b.sec{flex:0 0 28%;color:var(--text2)}' +
    '.pu-b.ok{border-color:rgba(34,197,94,.5);color:#22c55e;background:rgba(34,197,94,.08)}' +
    '.pu-foot{text-align:center;font-size:.72rem;color:var(--muted);margin-top:.5rem}' +
    '.pu-btns.col{flex-direction:column}' +
    '.pu-b.on{border-color:var(--accent);color:var(--accent);background:rgba(58,168,255,.1)}' +
    '.pu-warn{font-size:.74rem;color:#f59e0b;margin-top:.4rem;text-align:center}' +
    '@media (prefers-reduced-motion:reduce){.habit-chip.tappable{transition:none}}';
  document.head.appendChild(st);
}
