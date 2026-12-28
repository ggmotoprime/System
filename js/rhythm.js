// ══════════════════════════════════════════════
// RHYTHM.JS — Série corrigée, mode pause, « Ma semaine », étape du boss du jour
// À charger APRÈS fx.js (et après extras.js) et AVANT app.js.
// ══════════════════════════════════════════════

const PAUSE_KEY = 'ht_pause';   // { 'AAAA-MM-JJ': 1 }
const RH_DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

// ── Jours de pause ──
let _rhPauseRaw = null, _rhPause = {};
function loadPause() {
  const raw = localStorage.getItem(PAUSE_KEY);
  if (raw !== _rhPauseRaw) { _rhPauseRaw = raw; try { _rhPause = JSON.parse(raw || '{}') || {}; } catch (e) { _rhPause = {}; } }
  return _rhPause;
}
function isPaused(date) { return !!loadPause()[date]; }
function pauseCountMonth(date) {
  const p = loadPause(), m = date.slice(0, 7);
  return Object.keys(p).filter(d => d.slice(0, 7) === m).length;
}
function setPause(date, on) {
  const p = Object.assign({}, loadPause());
  if (on) p[date] = 1; else delete p[date];
  localStorage.setItem(PAUSE_KEY, JSON.stringify(p));
  rebuildAllData();
  renderToday();
}

// ── 1. Les calculs ignorent les jours de pause (ils ne comptent ni pour, ni contre toi) ──
function rhWrapFiltered(name) {
  const orig = window[name];
  if (typeof orig !== 'function') return;
  window[name] = function () {
    const paused = loadPause();
    if (!Object.keys(paused).length) return orig.apply(this, arguments);
    const saved = allData, filtered = {};
    Object.keys(saved).forEach(d => { if (!paused[d]) filtered[d] = saved[d]; });
    allData = filtered;
    try { return orig.apply(this, arguments); } finally { allData = saved; }
  };
}
['computeXP', 'computeMomentumBonus', 'computeSubPA', 'getSystemMessage', 'getUnlockedTitles', 'updateChronicles',
 'computeProphecy', 'getCurrentSeason', 'generateWeeklyQuests', 'generateWeeklyReport', 'buildContractBilan',
 'renderStats', 'renderComparison', 'renderBars', 'renderDonut', 'getBadges'].forEach(rhWrapFiltered);

// Message du Système un jour de pause
const _rhOrigSysMsg = getSystemMessage;
getSystemMessage = function (t) {
  if (isPaused(t)) return { text: 'Jour de pause : ta série est protégée. Récupère, le Système t\'attend demain.', tone: 'neutral' };
  return _rhOrigSysMsg.apply(this, arguments);
};

// ── 2. Série : plus de retour à 0 en cours de journée, et les pauses sont sautées ──
function computeStreak(today) {
  const paused = loadPause();
  const ok = d => hasPassif('endurance') ? scoreDay(d) >= HABITS.length - 1 : isPerfect(d);
  let s = 0;
  const c = new Date(today + 'T12:00:00');
  // Aujourd'hui pas encore parfait : on part d'hier. La série ne casse que si la journée se termine sans 10/10.
  if (!paused[today] && !ok(today)) c.setDate(c.getDate() - 1);
  for (let guard = 0; guard < 4000; guard++) {
    const d = habitIso(c);
    if (paused[d]) { c.setDate(c.getDate() - 1); continue; }
    if (!ok(d)) break;
    s++;
    c.setDate(c.getDate() - 1);
  }
  let best = 0, run = 0;
  Object.keys(allData).sort().forEach(d => {
    if (paused[d]) return;
    run = ok(d) ? run + 1 : 0;
    if (run > best) best = run;
  });
  return { streak: s, best: Math.max(best, s) };
}

// ── 3. Bouton « Pause » sous les habitudes ──
const _rhOrigChips = renderTodayChips;
renderTodayChips = function (t) {
  _rhOrigChips(t);
  try {
    const el = document.getElementById('today-chips');
    if (!el) return;
    const date = (t < GAME_START) ? t : (habitEditDate || t);
    const paused = isPaused(date);
    el.classList.toggle('rh-paused', paused);
    const bar = document.createElement('div');
    bar.className = 'rh-pausebar';
    const n = pauseCountMonth(date);
    bar.innerHTML = paused
      ? '<span>⏸ Jour en pause : il ne casse pas ta série. <small>(' + n + ' ce mois-ci)</small></span><button type="button" class="rh-pbtn on">Reprendre ce jour</button>'
      : '<span class="rh-hint">Malade, en voyage ?</span><button type="button" class="rh-pbtn">⏸ Mettre ce jour en pause</button>';
    bar.querySelector('button').addEventListener('click', () => setPause(date, !paused));
    const strip = el.querySelector('.hday-strip, .hday-note');
    if (strip && strip.nextSibling) el.insertBefore(bar, strip.nextSibling); else el.insertBefore(bar, el.firstChild);
  } catch (e) {}
};

const _rhOrigThreshold = renderThreshold;
renderThreshold = function (t) {
  _rhOrigThreshold(t);
  try {
    if (!isPaused(t)) return;
    const b = document.getElementById('threshold-banner');
    if (b) { b.className = 'threshold-banner'; b.style.cssText = 'display:block;background:var(--surface2);border:1px solid var(--border2);color:var(--text2);'; b.textContent = '⏸ Jour en pause : ta série est protégée.'; }
  } catch (e) {}
};

// ── 4. « Ma semaine » : 7 jours × 10 habitudes ──
let rhWeekOff = 0;
function rhRenderWeek() {
  const tab = document.getElementById('tab-today');
  if (!tab) return;
  const trial = toDay() < GAME_START;
  const startRef = trial ? toDay() : GAME_START;      // avant le départ : seul aujourd'hui compte (mode essai)
  let card = document.getElementById('rh-week');
  if (!card) {
    card = document.createElement('div');
    card.id = 'rh-week';
    card.className = 'card rh-week';
    const more = document.getElementById('fx-more');
    tab.insertBefore(card, more || null);
  }
  card.style.display = '';
  card.style.order = 7;
  const more = document.getElementById('fx-more'); if (more) more.style.order = 8;

  const today = toDay();
  const mon = habitShift(habitWeekStart(today), 7 * rhWeekOff);
  const dates = []; for (let i = 0; i < 7; i++) dates.push(habitShift(mon, i));
  const ini = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const paused = loadPause();
  const sp = (typeof loadSport === 'function') ? loadSport() : {};

  let head = '<div class="rh-row rh-hd"><div class="rh-name"></div>' + dates.map((d, i) => {
    const can = d >= startRef && d <= today;
    return '<button type="button" class="rh-cell rh-day' + (d === today ? ' today' : '') + '" data-date="' + d + '"' + (can ? '' : ' disabled') + ' aria-label="' + d + '">' + ini[i] + '<small>' + parseInt(d.slice(8), 10) + '</small></button>';
  }).join('') + '<div class="rh-tot"></div></div>';

  let totalDone = 0, totalPossible = 0;
  const per = [];
  const rows = HABITS.map((h, hi) => {
    let done = 0, poss = 0;
    const cells = dates.map(d => {
      if (d < startRef || d > today) return '<div class="rh-cell rh-na">·</div>';
      if (paused[d]) return '<div class="rh-cell rh-pause" title="Pause">⏸</div>';
      poss++;
      const ok = !!(allData[d] && allData[d][h]);
      if (ok) done++;
      if (h === 'Sport' && sp[d] === 'repos' && ok) return '<div class="rh-cell rh-rest" title="Repos">😴</div>';
      return '<div class="rh-cell ' + (ok ? 'rh-ok' : 'rh-no') + '"><i style="' + (ok ? 'background:' + COLORS[hi] : '') + '"></i></div>';
    }).join('');
    totalDone += done; totalPossible += poss; per.push({ h: h, done: done, poss: poss });
    return '<div class="rh-row"><div class="rh-name">' + h + '</div>' + cells + '<div class="rh-tot">' + (poss ? done + '/' + poss : '') + '</div></div>';
  }).join('');

  const played = per.filter(x => x.poss > 0);
  let summary = '';
  if (played.length) {
    const best = played.reduce((a, b) => (b.done / b.poss > a.done / a.poss ? b : a));
    const worst = played.reduce((a, b) => (b.done / b.poss < a.done / a.poss ? b : a));
    summary = '<div class="rh-sum">' + totalDone + '/' + totalPossible + ' cette semaine' +
      (best.h !== worst.h ? ' · <b>' + best.h + '</b> ' + best.done + '/' + best.poss + ' · à travailler : <b>' + worst.h + '</b> ' + worst.done + '/' + worst.poss : '') + '</div>';
  }
  const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const canPrev = !trial && habitShift(mon, -7) >= habitWeekStart(GAME_START);
  card.innerHTML =
    '<div class="rh-top"><div class="card-title" style="margin:0">Ma semaine</div><div class="rh-nav">' +
      '<button type="button" class="rh-arrow" id="rh-prev"' + (canPrev ? '' : ' disabled') + ' aria-label="Semaine précédente">‹</button>' +
      '<span>' + (rhWeekOff === 0 ? 'Cette semaine' : fmt(mon) + ' → ' + fmt(dates[6])) + '</span>' +
      '<button type="button" class="rh-arrow" id="rh-next"' + (rhWeekOff >= 0 ? ' disabled' : '') + ' aria-label="Semaine suivante">›</button>' +
    '</div></div>' + head + rows + summary;

  card.querySelector('#rh-prev').addEventListener('click', () => { rhWeekOff--; rhRenderWeek(); });
  card.querySelector('#rh-next').addEventListener('click', () => { rhWeekOff++; rhRenderWeek(); });
  card.querySelectorAll('.rh-day:not([disabled])').forEach(b => b.addEventListener('click', () => {
    habitEditDate = (b.dataset.date === today) ? null : b.dataset.date;
    renderToday();
    const chips = document.getElementById('today-chips');
    if (chips && chips.scrollIntoView) chips.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
}

// ── 5. Étape du jour du boss de la semaine ──
function rhBossStepIndex(boss, bd, today) {
  const steps = boss.s || [];
  const day = RH_DAYS[new Date(today + 'T12:00:00').getDay()];
  const byDay = steps.findIndex(x => String(x).toLowerCase().indexOf(day) === 0);
  if (byDay > -1) return byDay;
  const next = steps.findIndex((x, i) => !(bd.checks || []).includes(i));    // pas de jour dans le texte : prochaine étape à faire
  return next > -1 ? next : steps.length - 1;
}
function rhRenderBossStep() {
  const tab = document.getElementById('tab-today');
  if (!tab) return;
  let card = document.getElementById('rh-bossstep');
  const today = toDay();
  const trial = today < habitWeekStart(GAME_START);     // aperçu seulement avant le lundi de la semaine 1
  const boss = trial ? (getBosses().find(b => b.week === 1) || null) : getBossByWeek(getWN(today));
  if (!boss || !(boss.s || []).length) { if (card) card.style.display = 'none'; return; }
  const key = 'w' + boss.week + '_' + getWY(today);
  const bd = trial ? { checks: [], declared: null } : (S.boss()[key] || { checks: [], declared: null });
  if (!card) {
    card = document.createElement('div');
    card.id = 'rh-bossstep';
    card.className = 'card rh-bossstep';
    const chipsTop = (function () { let e = document.getElementById('today-chips'); while (e && e.parentElement !== tab) e = e.parentElement; return e; })();
    tab.insertBefore(card, chipsTop || null);
  }
  card.style.display = '';
  card.style.order = 3;
  const steps = boss.s;
  const idx = trial ? 0 : rhBossStepIndex(boss, bd, today);
  const done = (bd.checks || []).includes(idx);
  const nDone = (bd.checks || []).length;
  let inner;
  if (bd.declared === 'won') inner = '<div class="rh-bs-line">⚔️ <b>' + fxEsc(boss.n) + '</b> · boss vaincu ✅</div>';
  else if (bd.declared === 'failed') inner = '<div class="rh-bs-line">💀 <b>' + fxEsc(boss.n) + '</b> · boss échoué</div>';
  else inner =
    '<div class="rh-bs-top"><span>' + fxEsc(boss.i) + ' <b>' + fxEsc(boss.n) + '</b></span><span class="rh-bs-prog">' + nDone + '/' + steps.length + '</span></div>' +
    '<button type="button" class="rh-bs-step' + (done ? ' done' : '') + '" aria-pressed="' + done + '"' + (trial ? ' disabled' : '') + '>' +
      '<span class="rh-bs-box">' + (done ? '✓' : '') + '</span><span class="rh-bs-txt">' + fxEsc(steps[idx]) + '</span></button>';
  card.innerHTML = '<div class="rh-bs-lbl">' + (trial ? 'Étape du jour · aperçu : ce boss démarre le ' + habitDateLabel(habitWeekStart(GAME_START)) : 'Étape du jour') + '</div>' + inner;
  const btn = card.querySelector('.rh-bs-step');
  if (btn) btn.addEventListener('click', () => toggleBossCheck(idx, key));
  const top = card.querySelector('.rh-bs-top');
  if (top) { fxAttachBossInfo(top, () => boss); }
}

// On rafraîchit ces deux blocs à chaque affichage de l'écran Aujourd'hui et du boss
const _rhOrigToday = renderToday;
renderToday = function () {
  _rhOrigToday();
  try { rhRenderBossStep(); rhRenderWeek(); } catch (e) {}
};
const _rhOrigBoss = renderBoss;
renderBoss = function (today) {
  _rhOrigBoss(today);
  try { rhRenderBossStep(); } catch (e) {}
};

// ── 6. Styles ──
(function () {
  const st = document.createElement('style');
  st.textContent =
    '.rh-pausebar{grid-column:1/-1;flex-basis:100%;width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px;font-size:.72rem;color:var(--text2)}' +
    '.rh-hint{color:var(--muted)}' +
    '.rh-pbtn{font:inherit;font-size:.72rem;font-weight:600;padding:.4rem .75rem;min-height:36px;border-radius:999px;border:1px solid var(--border2);background:var(--surface2);color:var(--text2);cursor:pointer;white-space:nowrap}' +
    '.rh-pbtn.on{border-color:var(--accent);color:var(--accent);background:rgba(58,168,255,.1)}' +
    '#today-chips.rh-paused .habit-chip{opacity:.55}' +
    /* étape du boss */
    '.rh-bossstep{margin-bottom:12px}' +
    '.rh-bs-lbl{font-size:.68rem;font-weight:700;color:#a78bfa;margin-bottom:.35rem}' +
    '.rh-bs-top{display:flex;justify-content:space-between;align-items:center;font-size:.82rem;margin-bottom:.5rem}' +
    '.rh-bs-prog{font-family:\'DM Mono\',monospace;font-size:.72rem;color:var(--text2)}' +
    '.rh-bs-line{font-size:.82rem}' +
    '.rh-bs-step{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:.65rem .8rem;text-align:left;font:inherit;font-size:.84rem;color:var(--text);background:var(--surface2);border:1px solid rgba(139,92,246,.35);border-radius:12px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.rh-bs-step.done{border-color:rgba(34,197,94,.5);background:rgba(34,197,94,.08)}' +
    '.rh-bs-step.done .rh-bs-txt{text-decoration:line-through;color:var(--text2)}' +
    '.rh-bs-step:disabled{cursor:default;opacity:.75}' +
    '.rh-bs-box{flex:0 0 24px;height:24px;border-radius:7px;border:2px solid rgba(139,92,246,.6);display:flex;align-items:center;justify-content:center;font-weight:700;color:#22c55e}' +
    '.rh-bs-step.done .rh-bs-box{border-color:#22c55e}' +
    /* ma semaine */
    '.rh-week{margin-bottom:12px}' +
    '.rh-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem;gap:8px}' +
    '.rh-nav{display:flex;align-items:center;gap:6px;font-size:.7rem;color:var(--text2)}' +
    '.rh-arrow{width:32px;height:32px;font:inherit;font-size:1rem;color:var(--text2);background:var(--surface2);border:1px solid var(--border);border-radius:8px;cursor:pointer}' +
    '.rh-arrow:disabled{opacity:.35;cursor:default}' +
    '.rh-row{display:flex;align-items:center;gap:2px;min-height:26px}' +
    '.rh-name{flex:0 0 78px;font-size:.7rem;color:var(--text2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.rh-cell{flex:1;display:flex;align-items:center;justify-content:center;min-width:0;font-size:.72rem}' +
    '.rh-tot{flex:0 0 34px;text-align:right;font-family:\'DM Mono\',monospace;font-size:.64rem;color:var(--muted)}' +
    '.rh-cell i{display:block;width:11px;height:11px;border-radius:50%}' +
    '.rh-no i{border:1.5px solid rgba(248,113,113,.55)}' +
    '.rh-na{color:var(--muted);opacity:.4}' +
    '.rh-pause{color:var(--accent);opacity:.8}' +
    '.rh-day{flex-direction:column;gap:1px;padding:2px 0;font:inherit;font-size:.66rem;font-weight:600;color:var(--text2);background:none;border:1px solid transparent;border-radius:8px;cursor:pointer;line-height:1.1}' +
    '.rh-day small{font-size:.6rem;font-weight:400;color:var(--muted)}' +
    '.rh-day.today{border-color:var(--accent);color:var(--accent)}' +
    '.rh-day:disabled{cursor:default;opacity:.5}' +
    '.rh-hd{margin-bottom:2px}' +
    '.rh-sum{margin-top:.6rem;font-size:.72rem;color:var(--text2)}' +
    '.rh-sum b{color:var(--text)}';
  document.head.appendChild(st);
})();
