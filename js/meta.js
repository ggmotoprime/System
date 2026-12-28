// ══════════════════════════════════════════════
// META.JS — Badges et titres, Failles, Actes, « Ma raison », « Mes chiffres », registre enrichi
// À charger APRÈS rhythm.js et AVANT app.js.
// ══════════════════════════════════════════════

// ──────────────────────────────────────────────
// Outils
// ──────────────────────────────────────────────
function metaDaysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); }
function metaHash(str) { let h = 0; for (let i = 0; i < str.length; i++) { h = ((h << 5) - h + str.charCodeAt(i)) | 0; } return Math.abs(h); }
function metaSum(obj, from, to) { return Object.keys(obj).reduce((a, d) => a + ((d >= from && d <= to) ? (obj[d] || 0) : 0), 0); }

// Totaux depuis le début du jeu
function metaTotals() {
  const pu = (typeof loadPullups === 'function') ? loadPullups() : {};
  const sp = (typeof loadSport === 'function') ? loadSport() : {};
  const fiches = jLoad(SKILLLOG_KEY), parties = jLoad(CHESSLOG_KEY);
  const juzz = (typeof coranTotal === 'function') ? coranTotal() : 0;
  const failles = metaLoadFailles();
  return {
    pullups: Object.keys(pu).reduce((a, d) => a + (pu[d] || 0), 0),
    pullupRecord: Object.keys(pu).reduce((a, d) => Math.max(a, pu[d] || 0), 0),
    seances: Object.keys(sp).filter(d => sp[d] === 'seance').length,
    juzz: juzz, khatmas: Math.floor(juzz / 30),
    fiches: fiches.length, ficheCats: new Set(fiches.map(f => f.cat)).size,
    parties: parties.length, victoires: parties.filter(p => p.result === 'W').length, analysees: parties.filter(p => p.lesson && String(p.lesson).trim()).length,
    failles: failles.filter(f => f.state === 'done').length,
  };
}

// ──────────────────────────────────────────────
// 5. Badges et titres liés aux nouvelles données
// ──────────────────────────────────────────────
function metaBadgeList() {
  const t = metaTotals();
  let actsOk = [false, false, false, false];
  try { for (let i = 0; i < 4; i++) actsOk[i] = metaActStats(i).bossWon >= 10; } catch (e) {}
  return [
    { cat: '💪 Force et foi' },
    { e: '💪', n: 'Mille Tractions', h: '1 000 tractions au total', ok: t.pullups >= 1000 },
    { e: '🦾', n: 'Cinq Mille', h: '5 000 tractions au total', ok: t.pullups >= 5000 },
    { e: '🏆', n: 'Dix Mille', h: '10 000 tractions au total', ok: t.pullups >= 10000 },
    { e: '🏋️', n: '25 Séances', h: '25 séances de sport', ok: t.seances >= 25 },
    { e: '⚒️', n: '100 Séances', h: '100 séances de sport', ok: t.seances >= 100 },
    { e: '📗', n: 'Première Khatma', h: 'Coran lu en entier (30 juzz)', ok: t.juzz >= 30 },
    { e: '📚', n: 'Trois Khatmas', h: '90 juzz lus', ok: t.juzz >= 90 },
    { e: '🌙', n: 'Douze Khatmas', h: '360 juzz lus', ok: t.juzz >= 360 },
    { cat: '🧠 Savoir' },
    { e: '📝', n: '10 Fiches', h: '10 fiches Skill', ok: t.fiches >= 10 },
    { e: '🗂️', n: '50 Fiches', h: '50 fiches Skill', ok: t.fiches >= 50 },
    { e: '📓', n: '100 Fiches', h: '100 fiches Skill', ok: t.fiches >= 100 },
    { e: '🧭', n: 'Polymathe', h: 'Fiches dans 5 catégories différentes', ok: t.ficheCats >= 5 },
    { e: '♟️', n: '10 Victoires', h: '10 victoires aux échecs', ok: t.victoires >= 10 },
    { e: '🔎', n: 'Analyste', h: '50 parties analysées', ok: t.analysees >= 50 },
    { cat: '⚡ Failles et actes' },
    { e: '⚡', n: 'Première Faille', h: 'Refermer 1 faille', ok: t.failles >= 1 },
    { e: '🌀', n: 'Fermeur de Failles', h: 'Refermer 5 failles', ok: t.failles >= 5 },
    { e: '🌌', n: 'Maître des Failles', h: 'Refermer 10 failles', ok: t.failles >= 10 },
    { e: '🧱', n: 'Fondation posée', h: '10 boss vaincus sur 13 dans l\'Acte 1', ok: actsOk[0] },
    { e: '🔥', n: 'Montée accomplie', h: '10 boss vaincus sur 13 dans l\'Acte 2', ok: actsOk[1] },
    { e: '🌋', n: 'Épreuve du Feu', h: '10 boss vaincus sur 13 dans l\'Acte 3', ok: actsOk[2] },
    { e: '🏔️', n: 'Sommet atteint', h: '10 boss vaincus sur 13 dans l\'Acte 4', ok: actsOk[3] },
  ];
}
const _metaOrigBadges = getBadges;
getBadges = function () { return _metaOrigBadges.apply(this, arguments).concat(metaBadgeList()); };

[
  { id: 'tireur',        name: 'Le Tireur',            condition: () => metaTotals().pullups >= 1000 },
  { id: 'voix_du_livre', name: 'Voix du Livre',        condition: () => metaTotals().juzz >= 30 },
  { id: 'maitre_du_fer', name: 'Maître du Fer',        condition: () => metaTotals().seances >= 100 },
  { id: 'forgeron_savoir', name: 'Forgeron de Savoir', condition: () => metaTotals().fiches >= 50 },
  { id: 'stratege',      name: 'Le Stratège',          condition: () => metaTotals().victoires >= 10 },
  { id: 'fermeur_failles', name: 'Fermeur de Failles', condition: () => metaTotals().failles >= 10 },
  { id: 'bati_sur_roc',  name: 'Bâti sur le Roc',      condition: () => { try { return metaActStats(0).bossWon >= 10; } catch (e) { return false; } } },
].forEach(t => { if (!TITLES.some(x => x.id === t.id)) TITLES.push(t); });

// ──────────────────────────────────────────────
// 7. Actes : les saisons suivent les 4 actes des boss (13 semaines chacun)
// ──────────────────────────────────────────────
const META_ACTS = [
  { n: 1, name: 'Fondation' },
  { n: 2, name: 'Montée en puissance' },
  { n: 3, name: 'Le Feu' },
  { n: 4, name: 'L\'Ascension' },
];
function metaActRange(i) {
  const start = habitShift(habitWeekStart(GAME_START), 91 * i);      // les actes suivent les semaines de boss (S1 = lundi 28 déc.)
  return { start: start, end: habitShift(start, 90), w1: i * 13 + 1, w2: i * 13 + 13 };
}
function metaActIndex(today) {
  const d = metaDaysBetween(habitWeekStart(GAME_START), today);
  return Math.max(0, Math.min(3, Math.floor(d / 91)));
}
function metaBossKey(week) { return 'w' + week + '_' + getWY(habitShift(habitWeekStart(GAME_START), 7 * (week - 1))); }
// Le boss de la semaine 1 est actif dès le lundi 28 décembre
function getBossByWeek(wn) {
  if (toDay() < habitWeekStart(GAME_START) && wn === getWN(toDay())) return null;
  return getBosses().find(b => b.week === wn) || null;
}

function metaActStats(i) {
  const r = metaActRange(i), today = toDay();
  const upto = today < r.end ? today : r.end;
  const pu = loadPullups(), sp = loadSport(), co = loadCoran();
  const paused = loadPause();
  const days = Object.keys(allData).filter(d => d >= r.start && d <= upto && !paused[d]);
  const perfect = days.filter(d => isPerfect(d)).length;
  const done = days.reduce((a, d) => a + scoreDay(d), 0);
  const rate = days.length ? Math.round(done / (days.length * HABITS.length) * 100) : 0;
  const bossData = S.boss();
  let won = 0, failed = 0;
  for (let w = r.w1; w <= r.w2; w++) { const b = bossData[metaBossKey(w)]; if (b && b.declared === 'won') won++; else if (b && b.declared === 'failed') failed++; }
  const habitTotals = {};
  HABITS.forEach(h => { habitTotals[h] = days.filter(d => allData[d] && allData[d][h]).length; });
  const bestH = days.length ? HABITS.reduce((a, b) => (habitTotals[b] > habitTotals[a] ? b : a)) : null;
  const worstH = days.length ? HABITS.reduce((a, b) => (habitTotals[b] < habitTotals[a] ? b : a)) : null;
  return {
    i: i, name: META_ACTS[i].name, start: r.start, end: r.end, days: days.length, perfect: perfect, rate: rate,
    bossWon: won, bossFailed: failed, bestH: bestH, worstH: worstH, bestN: bestH ? habitTotals[bestH] : 0, worstN: worstH ? habitTotals[worstH] : 0,
    pullups: metaSum(pu, r.start, upto), seances: Object.keys(sp).filter(d => sp[d] === 'seance' && d >= r.start && d <= upto).length,
    juzz: metaSum(co, r.start, upto),
    fiches: jLoad(SKILLLOG_KEY).filter(f => f.date >= r.start && f.date <= upto).length,
    parties: jLoad(CHESSLOG_KEY).filter(p => p.date >= r.start && p.date <= upto).length,
    failles: metaLoadFailles().filter(f => f.state === 'done' && f.date >= r.start && f.date <= upto).length,
    finished: today > r.end,
  };
}

function getCurrentSeason(today) {
  const i = metaActIndex(today), r = metaActRange(i);
  const gameDay = Math.max(0, metaDaysBetween(habitWeekStart(GAME_START), today));
  const daysDone = Math.max(0, Math.min(91, gameDay - 91 * i + (today >= habitWeekStart(GAME_START) ? 1 : 0)));
  const daysLeft = Math.max(0, 91 - daysDone);
  const st = metaActStats(i);
  return {
    number: i + 1, name: META_ACTS[i].name, start: r.start, end: r.end, daysLeft: daysLeft, daysDone: daysDone,
    pct: Math.round(daysDone / 91 * 100), perfect: st.perfect, streak: computeStreak(today).streak, bossWon: st.bossWon,
    week: Math.min(13, Math.max(1, Math.floor(daysDone / 7) + 1)),
  };
}
function renderSeason(today) {
  const el = document.getElementById('season-banner');
  if (!el) return;
  const s = getCurrentSeason(today);
  el.style.display = 'block';
  el.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">' +
      '<div style="font-size:.62rem;color:#a78bfa;text-transform:uppercase;letter-spacing:.1em;font-weight:600;">⚔️ Acte ' + s.number + ' — ' + s.name + '</div>' +
      '<div style="font-size:.62rem;font-family:\'DM Mono\',monospace;color:var(--muted);">S' + s.week + '/13 · J' + s.daysDone + '/91 · ' + s.daysLeft + 'j restants</div>' +
    '</div>' +
    '<div style="background:var(--surface3);border-radius:4px;height:4px;overflow:hidden;"><div style="height:100%;border-radius:4px;background:linear-gradient(90deg,#7c3aed,#a855f7);width:' + s.pct + '%;transition:width 1s;"></div></div>' +
    '<div style="display:flex;gap:12px;margin-top:6px;font-size:.62rem;color:var(--muted);">' +
      '<span>✅ ' + s.perfect + ' parfaites</span><span>🔥 ' + s.streak + 'j streak</span><span>⚔️ ' + s.bossWon + '/13 boss</span></div>';
}

function metaActCardHtml(st) {
  const state = st.finished ? '✔ Terminé' : (st.days ? 'En cours' : 'À venir');
  if (!st.days && !st.finished) return '<div class="mt-act mt-dim"><b>Acte ' + (st.i + 1) + ' · ' + st.name + '</b><span>À venir</span></div>';
  return '<div class="mt-act"><div class="mt-act-h"><b>Acte ' + (st.i + 1) + ' · ' + st.name + '</b><span>' + state + '</span></div>' +
    '<div class="mt-act-g">' +
      '<span>✅ ' + st.perfect + ' jours parfaits</span><span>📈 ' + st.rate + ' % de réussite</span>' +
      '<span>⚔️ ' + st.bossWon + '/13 boss' + (st.bossFailed ? ' · ' + st.bossFailed + ' raté' + (st.bossFailed > 1 ? 's' : '') : '') + '</span><span>💪 ' + st.pullups + ' tractions</span>' +
      '<span>🏋️ ' + st.seances + ' séances</span><span>📖 ' + st.juzz + ' juzz</span>' +
      '<span>📝 ' + st.fiches + ' fiches</span><span>♟️ ' + st.parties + ' parties</span><span>⚡ ' + st.failles + ' failles</span></div>' +
    (st.bestH ? '<div class="mt-act-n">Le plus tenu : <b>' + st.bestH + '</b> (' + st.bestN + ' jours) · à renforcer : <b>' + st.worstH + '</b> (' + st.worstN + ' jours)</div>' : '') + '</div>';
}
function metaOpenActBilan(i) {
  const st = metaActStats(i);
  const ov = jSheet('ab-overlay',
    '<div class="pu-panel jf">' +
      '<div class="pu-head"><span>🏁 Acte ' + (i + 1) + ' terminé : ' + st.name + '</span><button type="button" class="pu-x" id="ab-x" aria-label="Fermer">×</button></div>' +
      '<div class="pu-sub">' + jShortDate(st.start) + ' → ' + jShortDate(st.end) + '</div>' + metaActCardHtml(st) +
      '<div class="pu-btns"><button type="button" class="pu-b ok" id="ab-go">Continuer</button></div>' +
    '</div>');
  const close = () => jClose('ab-overlay');
  ov.querySelector('#ab-x').addEventListener('click', close);
  ov.querySelector('#ab-go').addEventListener('click', close);
}
function metaCheckActBilan() {
  const today = toDay();
  if (today < GAME_START) return;
  for (let i = 0; i < 4; i++) {
    if (today > metaActRange(i).end && !localStorage.getItem('ht_act_bilan_' + i)) {
      localStorage.setItem('ht_act_bilan_' + i, '1');
      metaOpenActBilan(i);
      return;
    }
  }
}

// ──────────────────────────────────────────────
// 6. Failles : quêtes surprise de 24 à 48 h
// ──────────────────────────────────────────────
const FAILLES_KEY = 'ht_failles';
const FAILLE_GAP_DAYS = 3;     // au moins 3 jours entre deux failles
const FAILLES = [
  { a: 'physique', n: '50 pompes avant ce soir', h: 24, pa: 50, pd: 200 },
  { a: 'physique', n: 'Sortie de 5 km (course ou marche rapide)', h: 24, pa: 60, pd: 220 },
  { a: 'physique', n: '100 squats dans la journée', h: 24, pa: 50, pd: 200 },
  { a: 'physique', n: 'Gainage : 3 minutes cumulées', h: 24, pa: 40, pd: 150 },
  { a: 'physique', n: '20 dips dans la journée', h: 24, pa: 60, pd: 250 },
  { a: 'discipline', n: 'Réveil sans snooze demain matin', h: 48, pa: 40, pd: 150 },
  { a: 'discipline', n: '2 heures sans téléphone', h: 24, pa: 50, pd: 200 },
  { a: 'discipline', n: 'Faire la tâche que tu repousses depuis une semaine', h: 48, pa: 60, pd: 250 },
  { a: 'discipline', n: 'Ranger ton espace de travail à fond', h: 24, pa: 40, pd: 150 },
  { a: 'discipline', n: 'Douche froide (2 min) aujourd\'hui et demain', h: 48, pa: 50, pd: 200 },
  { a: 'nutrition', n: 'Cuisiner un repas complet avec un ingrédient nouveau', h: 48, pa: 50, pd: 200 },
  { a: 'nutrition', n: 'Zéro sucre ajouté pendant 24 h', h: 24, pa: 50, pd: 200 },
  { a: 'nutrition', n: 'Préparer tes repas de demain ce soir', h: 24, pa: 40, pd: 150 },
  { a: 'nutrition', n: 'Boire 3 L d\'eau aujourd\'hui', h: 24, pa: 40, pd: 150 },
  { a: 'spiritualite', n: 'Lire un juzz de plus que d\'habitude', h: 24, pa: 60, pd: 250 },
  { a: 'spiritualite', n: 'Prier tahajjud cette nuit', h: 24, pa: 70, pd: 300 },
  { a: 'spiritualite', n: 'Faire une aumône surprise', h: 48, pa: 50, pd: 200 },
  { a: 'spiritualite', n: 'Écouter 30 minutes de cours sur un sujet que tu ignores', h: 48, pa: 50, pd: 200 },
  { a: 'spiritualite', n: 'Jeûne surérogatoire demain', h: 48, pa: 70, pd: 300 },
  { a: 'intelligence', n: 'Apprendre 25 mots d\'arabe et les réviser ce soir', h: 24, pa: 50, pd: 200 },
  { a: 'intelligence', n: 'Résoudre 15 puzzles d\'échecs', h: 24, pa: 40, pd: 150 },
  { a: 'intelligence', n: 'Lire 40 pages d\'un livre', h: 24, pa: 50, pd: 200 },
  { a: 'intelligence', n: 'Expliquer à quelqu\'un ce que tu as appris cette semaine', h: 48, pa: 50, pd: 200 },
  { a: 'mental', n: '30 minutes de silence complet, sans écran', h: 24, pa: 50, pd: 200 },
  { a: 'mental', n: 'Écrire ce qui te préoccupe, avec une action pour chaque point', h: 24, pa: 40, pd: 150 },
  { a: 'mental', n: 'Marcher 45 minutes dehors sans écouteurs', h: 24, pa: 50, pd: 200 },
  { a: 'mental', n: 'Faire avant midi demain la chose que tu redoutes', h: 48, pa: 70, pd: 300 },
  { a: 'social', n: 'Appeler 2 personnes que tu n\'as pas appelées depuis un mois', h: 48, pa: 60, pd: 250 },
  { a: 'social', n: 'Faire un compliment sincère à 3 personnes', h: 24, pa: 40, pd: 150 },
  { a: 'social', n: 'Inviter quelqu\'un à partager un repas ou un thé', h: 48, pa: 60, pd: 250 },
  { a: 'social', n: 'Rendre un service sans qu\'on te le demande', h: 24, pa: 50, pd: 200 },
  { a: 'execution', n: 'Terminer une tâche administrative en retard', h: 24, pa: 50, pd: 200 },
  { a: 'execution', n: '2 heures de travail concentré sur ton projet', h: 24, pa: 60, pd: 250 },
  { a: 'execution', n: 'Envoyer ou publier ce que tu repousses', h: 48, pa: 60, pd: 250 },
  { a: 'execution', n: 'Réparer ou installer quelque chose chez toi', h: 48, pa: 50, pd: 200 },
];
function metaLoadFailles() { try { const a = JSON.parse(localStorage.getItem(FAILLES_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function metaSaveFailles(a) { localStorage.setItem(FAILLES_KEY, JSON.stringify(a)); }
function metaOpenFaille() { return metaLoadFailles().find(f => f.state === 'open') || null; }

// Ferme celles qui ont expiré, et en ouvre une nouvelle de temps en temps
function metaFailleTick(force) {
  const now = Date.now(), today = toDay();
  let list = metaLoadFailles(), changed = false;
  list.forEach(f => { if (f.state === 'open' && now >= f.expires) { f.state = 'expired'; changed = true; } });
  const open = list.find(f => f.state === 'open');
  const h = new Date().getHours();
  if (!open && today >= habitShift(GAME_START, 2) && (force || (h >= 8 && h < 21))) {
    const last = list.length ? list.map(f => f.date).sort().pop() : null;
    const gapOk = !last || metaDaysBetween(last, today) >= FAILLE_GAP_DAYS;
    const todayDone = list.some(f => f.date === today);
    if (!todayDone && gapOk && (force || metaHash(today + 'faille') % 100 < 45)) {
      const recent = list.slice(-6).map(f => f.n);
      const pool = FAILLES.filter(x => recent.indexOf(x.n) === -1);
      const pick = pool[metaHash(today + 'pick' + list.length) % pool.length];
      list.push({ id: 'f' + now.toString(36), date: today, n: pick.n, a: pick.a, pa: pick.pa, pd: pick.pd, opened: now, expires: now + pick.h * 3600000, state: 'open' });
      changed = true;
    }
  }
  if (changed) metaSaveFailles(list);
  return changed;
}
function metaCloseFaille(id) {
  const list = metaLoadFailles(), f = list.find(x => x.id === id);
  if (!f || f.state !== 'open' || Date.now() >= f.expires) { metaRenderFaille(); return; }
  f.state = 'done'; f.doneAt = Date.now();
  metaSaveFailles(list);
  renderToday();
  try { checkAwakening(); } catch (e) {}
}
function metaFmtLeft(ms) {
  const m = Math.max(0, Math.floor(ms / 60000)), h = Math.floor(m / 60);
  return h >= 1 ? h + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min';
}
function metaRenderFaille() {
  const tab = document.getElementById('tab-today');
  if (!tab) return;
  let card = document.getElementById('meta-faille');
  const today = toDay();
  const list = metaLoadFailles();
  const open = list.find(f => f.state === 'open');
  const doneToday = list.filter(f => f.state === 'done' && f.date === today).pop();
  const show = open || doneToday;
  if (!show) { if (card) card.style.display = 'none'; return; }
  if (!card) {
    card = document.createElement('div');
    card.id = 'meta-faille';
    card.className = 'card mt-faille';
    const sys = document.getElementById('system-msg');
    let anchor = sys; while (anchor && anchor.parentElement !== tab) anchor = anchor.parentElement;
    tab.insertBefore(card, anchor ? anchor.nextSibling : tab.firstChild);
  }
  card.style.display = '';
  card.style.order = 2;
  const attr = ATTRIBUTES.find(a => a.id === show.a);
  const rew = '+' + show.pa + ' PA' + (attr ? ' ' + attr.emoji + ' ' + attr.name : '') + ' · +' + show.pd + ' PD';
  if (open) {
    card.innerHTML =
      '<div class="mt-f-top"><span class="mt-f-tag">⚡ FAILLE DÉTECTÉE</span><span class="mt-f-time" id="mt-f-time">' + metaFmtLeft(open.expires - Date.now()) + '</span></div>' +
      '<div class="mt-f-name">' + fxEsc(open.n) + '</div><div class="mt-f-rew">' + rew + '</div>' +
      '<div class="pu-btns"><button type="button" class="pu-b ok" id="mt-f-done">✅ Faille refermée</button></div>' +
      '<div class="mt-f-note">Si le temps expire, elle se referme toute seule, sans pénalité.</div>';
    card.querySelector('#mt-f-done').addEventListener('click', () => metaCloseFaille(open.id));
  } else {
    card.innerHTML = '<div class="mt-f-top"><span class="mt-f-tag ok">✅ FAILLE REFERMÉE</span></div><div class="mt-f-name">' + fxEsc(show.n) + '</div><div class="mt-f-rew">' + rew + '</div>';
  }
}
// PD et PA des failles refermées
const _metaOrigXP = computeXP;
computeXP = function () { return _metaOrigXP.apply(this, arguments) + metaLoadFailles().filter(f => f.state === 'done').reduce((a, f) => a + (f.pd || 0), 0); };
const _metaOrigSubPA = computeSubPA;
computeSubPA = function () {
  const pa = _metaOrigSubPA.apply(this, arguments);
  metaLoadFailles().filter(f => f.state === 'done').forEach(f => {
    const attr = ATTRIBUTES.find(a => a.id === f.a);
    if (!attr) return;
    const per = Math.floor((f.pa || 0) / attr.subs.length);
    attr.subs.forEach(s => { pa[s.id] = (pa[s.id] || 0) + per; });
  });
  return pa;
};

// ──────────────────────────────────────────────
// 8. « Ma raison »
// ──────────────────────────────────────────────
const RAISON_KEY = 'ht_raison';
function metaRaison() { return (localStorage.getItem(RAISON_KEY) || '').trim(); }
function metaOpenRaison() {
  const cur = metaRaison();
  const ov = jSheet('rs-overlay',
    '<div class="pu-panel jf">' +
      '<div class="pu-head"><span>💬 Ma raison</span><button type="button" class="pu-x" id="rs-x" aria-label="Fermer">×</button></div>' +
      '<div class="jf-note" style="margin-bottom:.7rem">Écris en une ou deux phrases <b>pourquoi tu fais tout ça</b>. Le Système te la rappellera le lundi, et les jours où ça devient difficile.</div>' +
      '<textarea class="jf-input" id="rs-text" rows="4" maxlength="240" placeholder="Je le fais pour…">' + jEsc(cur) + '</textarea>' +
      '<div class="pu-btns"><button type="button" class="pu-b ok" id="rs-save">Enregistrer</button></div>' +
      (cur ? '<div class="pu-btns"><button type="button" class="pu-b sec" id="rs-clear">Effacer</button></div>' : '') +
    '</div>');
  ov.querySelector('#rs-x').addEventListener('click', () => jClose('rs-overlay'));
  ov.querySelector('#rs-save').addEventListener('click', () => { localStorage.setItem(RAISON_KEY, ov.querySelector('#rs-text').value.trim().slice(0, 240)); jClose('rs-overlay'); renderToday(); });
  const clr = ov.querySelector('#rs-clear');
  if (clr) clr.addEventListener('click', () => { localStorage.removeItem(RAISON_KEY); jClose('rs-overlay'); renderToday(); });
}
// Le Système rappelle ta raison : le lundi, les jours difficiles et quand la série vient de casser
const _metaOrigSysMsg = getSystemMessage;
getSystemMessage = function (t) {
  const m = _metaOrigSysMsg.apply(this, arguments);
  try {
    const r = metaRaison();
    if (!r || !m || isPaused(t) || t < GAME_START) return m;
    const score = scoreDay(t), hour = new Date().getHours();
    const monday = new Date(t + 'T12:00:00').getDay() === 1;
    const hard = (score < 5 && hour >= 15) || (m.tone && m.tone !== 'positive' && m.tone !== 'neutral' && score < 7);
    if (monday || hard) return { text: m.text + '<br><i style="opacity:.9">« ' + jEsc(r) + ' »</i>', tone: m.tone };
  } catch (e) {}
  return m;
};

// ──────────────────────────────────────────────
// 9. « Mes chiffres »
// ──────────────────────────────────────────────
let metaCharts = [];
function metaNewChart(canvasId, cfg) {
  const cv = document.getElementById(canvasId);
  if (!cv || typeof Chart === 'undefined') return;
  metaCharts.push(new Chart(cv.getContext('2d'), cfg));
}
function renderChiffres() {
  const root = document.getElementById('chiffres-content');
  if (!root) return;
  metaCharts.forEach(c => { try { c.destroy(); } catch (e) {} });
  metaCharts = [];
  const t = metaTotals(), today = toDay();
  const { best } = computeStreak(today);
  const perfect = Object.keys(allData).filter(d => isPerfect(d)).length;
  const cs = getComputedStyle(document.documentElement);
  const accent = cs.getPropertyValue('--accent').trim() || '#3aa8ff';
  const text2 = cs.getPropertyValue('--text2').trim() || '#8ea6c4';
  const gridC = 'rgba(120,160,220,.15)';
  const axis = { ticks: { color: text2, font: { size: 10 } }, grid: { color: gridC } };

  const kpi = (v, l) => '<div class="mt-kpi"><b>' + v + '</b><span>' + l + '</span></div>';
  let html = '<div class="mt-kpis">' +
    kpi(t.pullups, 'tractions') + kpi(t.seances, 'séances de sport') + kpi(t.juzz + ' <small>(' + t.khatmas + ' khatma' + (t.khatmas > 1 ? 's' : '') + ')</small>', 'juzz lus') +
    kpi(t.fiches, 'fiches Skill') + kpi(t.parties + ' <small>(' + t.victoires + ' V)</small>', 'parties d\'échecs') + kpi(t.failles, 'failles refermées') +
    kpi(perfect, 'jours parfaits') + kpi(best, 'meilleure série') + '</div>';
  const chartCard = (id, title, empty) => '<div class="card mt-chart"><div class="card-title">' + title + '</div>' + (empty ? '<div class="jf-empty">Pas encore de données.</div>' : '<div class="mt-cwrap"><canvas id="' + id + '"></canvas></div>') + '</div>';

  // Tractions : 28 derniers jours
  const pu = loadPullups();
  const startRef = today < GAME_START ? today : GAME_START;
  const from = habitShift(today, -27) < startRef ? startRef : habitShift(today, -27);
  const puDays = []; for (let d = from; d <= today; d = habitShift(d, 1)) puDays.push(d);
  html += chartCard('mt-pullups', 'Tractions par jour (28 derniers jours)', !Object.keys(pu).length);
  // Séances par semaine (12 dernières semaines)
  const sp = loadSport();
  const weeks = []; for (let i = 11; i >= 0; i--) { const w = habitShift(habitWeekStart(today), -7 * i); if (w >= habitWeekStart(startRef)) weeks.push(w); }
  const weekSeances = weeks.map(w => { let n = 0; for (let k = 0; k < 7; k++) if (sp[habitShift(w, k)] === 'seance') n++; return n; });
  html += chartCard('mt-sport', 'Séances de sport par semaine', !weekSeances.some(n => n > 0));
  // Juzz cumulés
  const co = loadCoran();
  let cum = 0; const juzzPts = puDays.length ? [] : [];
  const coDays = []; for (let d = startRef; d <= today; d = habitShift(d, 1)) coDays.push(d);
  const juzzCum = coDays.map(d => { cum += co[d] || 0; return cum; });
  html += chartCard('mt-juzz', 'Juzz lus (cumulé) · ' + t.khatmas + ' lecture' + (t.khatmas > 1 ? 's' : '') + ' complète' + (t.khatmas > 1 ? 's' : ''), !t.juzz);
  // Échecs
  const games = jLoad(CHESSLOG_KEY);
  const W = games.filter(g => g.result === 'W').length, D = games.filter(g => g.result === 'D').length, L = games.filter(g => g.result === 'L').length;
  html += chartCard('mt-chess', 'Échecs : victoires, nulles, défaites', !games.length);
  // Fiches par catégorie
  const byCat = {}; jLoad(SKILLLOG_KEY).forEach(f => { byCat[f.cat] = (byCat[f.cat] || 0) + 1; });
  const catNames = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a]).slice(0, 10);
  html += chartCard('mt-fiches', 'Fiches Skill par catégorie', !catNames.length);
  // Bilan des actes
  html += '<div class="card"><div class="card-title">Bilan des 4 actes</div>' + [0, 1, 2, 3].map(i => metaActCardHtml(metaActStats(i))).join('') + '</div>';
  root.innerHTML = html;

  if (Object.keys(pu).length) metaNewChart('mt-pullups', { type: 'bar',
    data: { labels: puDays.map(d => parseInt(d.slice(8), 10) + '/' + d.slice(5, 7)), datasets: [
      { label: 'Tractions', data: puDays.map(d => pu[d] || 0), backgroundColor: 'rgba(58,168,255,.65)', borderRadius: 3 },
      { label: 'Objectif', type: 'line', data: puDays.map(d => pullupTarget(d)), borderColor: '#f59e0b', borderWidth: 2, pointRadius: 0, stepped: true } ] },
    options: { responsive: true, plugins: { legend: { labels: { color: text2, boxWidth: 10, font: { size: 10 } } } }, scales: { x: axis, y: Object.assign({ beginAtZero: true }, axis) } } });
  if (weekSeances.some(n => n > 0)) metaNewChart('mt-sport', { type: 'bar',
    data: { labels: weeks.map(w => parseInt(w.slice(8), 10) + '/' + w.slice(5, 7)), datasets: [
      { label: 'Séances', data: weekSeances, backgroundColor: 'rgba(34,197,94,.65)', borderRadius: 3 },
      { label: 'Objectif', type: 'line', data: weeks.map(() => SPORT_TARGET), borderColor: '#f59e0b', borderWidth: 2, pointRadius: 0 } ] },
    options: { responsive: true, plugins: { legend: { labels: { color: text2, boxWidth: 10, font: { size: 10 } } } }, scales: { x: axis, y: Object.assign({ beginAtZero: true, suggestedMax: 6 }, axis) } } });
  if (t.juzz) metaNewChart('mt-juzz', { type: 'line',
    data: { labels: coDays.map(d => parseInt(d.slice(8), 10) + '/' + d.slice(5, 7)), datasets: [{ label: 'Juzz', data: juzzCum, borderColor: accent, backgroundColor: 'rgba(58,168,255,.15)', fill: true, pointRadius: 0, tension: .25 }] },
    options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: axis, y: Object.assign({ beginAtZero: true }, axis) } } });
  if (games.length) metaNewChart('mt-chess', { type: 'doughnut',
    data: { labels: ['Victoires', 'Nulles', 'Défaites'], datasets: [{ data: [W, D, L], backgroundColor: ['#22c55e', '#eab308', '#ef4444'], borderWidth: 0 }] },
    options: { cutout: '62%', plugins: { legend: { position: 'bottom', labels: { color: text2, font: { size: 10 } } } } } });
  if (catNames.length) metaNewChart('mt-fiches', { type: 'bar',
    data: { labels: catNames, datasets: [{ label: 'Fiches', data: catNames.map(c => byCat[c]), backgroundColor: 'rgba(167,139,250,.7)', borderRadius: 3 }] },
    options: { indexAxis: 'y', responsive: true, plugins: { legend: { display: false } }, scales: { x: Object.assign({ beginAtZero: true, ticks: { color: text2, stepSize: 1, font: { size: 10 } } }, { grid: { color: gridC } }), y: axis } } });
}

// Onglets virtuels et panneau « Chiffres »
function metaEnsureTabs() {
  const bar = document.querySelector('.tab-bar');
  [['chiffres', '📈 Chiffres'], ['raison', '💬 Ma raison']].forEach(([id, label]) => {
    if (bar && !bar.querySelector('[data-tab="' + id + '"]')) { const b = document.createElement('button'); b.className = 'tab-btn'; b.dataset.tab = id; b.textContent = label; bar.appendChild(b); }
  });
  const stats = document.getElementById('tab-stats');
  if (stats && !document.getElementById('tab-chiffres')) {
    const p = document.createElement('div');
    p.className = 'tab-content'; p.id = 'tab-chiffres';
    p.innerHTML = '<div id="chiffres-content"></div>';
    stats.parentNode.insertBefore(p, stats.nextSibling);
  }
  const prog = NAV_GROUPS.find(g => g.id === 'progress'), more = NAV_GROUPS.find(g => g.id === 'more');
  if (prog && !prog.items.some(i => i.tab === 'chiffres')) prog.items.splice(1, 0, { tab: 'chiffres' });
  if (more && !more.items.some(i => i.tab === 'raison')) more.items.splice(2, 0, { tab: 'raison' });
  try { navRefresh(); } catch (e) {}
}
const _metaOrigSwitchTab = switchTab;
switchTab = function (name) {
  if (name === 'raison') { metaOpenRaison(); return; }          // simple fenêtre : on ne change pas d'écran
  _metaOrigSwitchTab(name);
  if (name === 'chiffres') renderChiffres();
};

// ──────────────────────────────────────────────
// 10. Registre du dimanche : chiffres de la semaine
// ──────────────────────────────────────────────
function metaWeekChiffres(dateInWeek) {
  const mon = habitWeekStart(dateInWeek), sun = habitShift(mon, 6);
  const pu = loadPullups(), sp = loadSport(), co = loadCoran();
  const parties = jLoad(CHESSLOG_KEY).filter(p => p.date >= mon && p.date <= sun);
  return {
    pullups: metaSum(pu, mon, sun),
    seances: Object.keys(sp).filter(d => sp[d] === 'seance' && d >= mon && d <= sun).length,
    juzz: metaSum(co, mon, sun),
    fiches: jLoad(SKILLLOG_KEY).filter(f => f.date >= mon && f.date <= sun).length,
    parties: parties.length, victoires: parties.filter(p => p.result === 'W').length,
    failles: metaLoadFailles().filter(f => f.state === 'done' && f.date >= mon && f.date <= sun).length,
    pauses: Object.keys(loadPause()).filter(d => d >= mon && d <= sun).length,
  };
}
const _metaOrigGenReport = generateWeeklyReport;
generateWeeklyReport = function (today) {
  const r = _metaOrigGenReport.apply(this, arguments);
  try {
    if (r && !r.chiffres) { r.chiffres = metaWeekChiffres(today); localStorage.setItem(getReportKey(today), JSON.stringify(r)); }
  } catch (e) {}
  return r;
};
const _metaOrigReportPage = renderReportPage;
renderReportPage = function () {
  _metaOrigReportPage();
  try {
    const el = document.getElementById('report-page');
    const reports = getAllReports();
    if (!el) return;
    Array.prototype.forEach.call(el.children, (card, i) => {
      const c = reports[i] && reports[i].chiffres;
      if (!c || card.querySelector('.mt-rep')) return;
      const d = document.createElement('div');
      d.className = 'mt-rep';
      d.innerHTML = '<div class="mt-rep-t">📊 Chiffres de la semaine</div><div class="mt-rep-g">' +
        '<span>💪 ' + c.pullups + ' tractions</span><span>🏋️ ' + c.seances + ' séances</span><span>📖 ' + c.juzz + ' juzz</span>' +
        '<span>📝 ' + c.fiches + ' fiches</span><span>♟️ ' + c.parties + ' parties (' + c.victoires + ' V)</span><span>⚡ ' + c.failles + ' faille' + (c.failles > 1 ? 's' : '') + '</span>' +
        (c.pauses ? '<span>⏸ ' + c.pauses + ' pause' + (c.pauses > 1 ? 's' : '') + '</span>' : '') + '</div>';
      card.appendChild(d);
    });
  } catch (e) {}
};

// ──────────────────────────────────────────────
// Branchements généraux
// ──────────────────────────────────────────────
const _metaOrigToday = renderToday;
renderToday = function () {
  _metaOrigToday();
  try { metaFailleTick(); metaRenderFaille(); } catch (e) {}
};

function metaInit() {
  metaEnsureTabs();
  setTimeout(() => { try { metaCheckActBilan(); } catch (e) {} }, 1200);
  setInterval(() => {
    try {
      const changed = metaFailleTick();
      const t = document.getElementById('mt-f-time'), f = metaOpenFaille();
      if (changed || (!f && document.getElementById('meta-faille') && document.getElementById('meta-faille').style.display !== 'none' && !metaLoadFailles().some(x => x.state === 'done' && x.date === toDay()))) metaRenderFaille();
      else if (t && f) t.textContent = metaFmtLeft(f.expires - Date.now());
    } catch (e) {}
  }, 30000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', metaInit); else metaInit();

(function () {
  const st = document.createElement('style');
  st.textContent =
    '.mt-kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px}' +
    '@media (min-width:600px){.mt-kpis{grid-template-columns:repeat(4,1fr)}}' +
    '.mt-kpi{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:.7rem .8rem;display:flex;flex-direction:column;gap:2px}' +
    '.mt-kpi b{font-size:1.25rem;font-family:\'DM Mono\',monospace}.mt-kpi b small{font-size:.65rem;font-weight:400;color:var(--text2)}' +
    '.mt-kpi span{font-size:.68rem;color:var(--text2)}' +
    '.mt-chart{margin-bottom:12px}.mt-cwrap{position:relative;max-width:560px;margin:0 auto}' +
    '.mt-act{padding:.7rem .8rem;margin-bottom:8px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;font-size:.78rem}' +
    '.mt-act.mt-dim{display:flex;justify-content:space-between;color:var(--muted)}' +
    '.mt-act-h{display:flex;justify-content:space-between;margin-bottom:.4rem}.mt-act-h span{font-size:.68rem;color:var(--accent)}' +
    '.mt-act-g{display:grid;grid-template-columns:repeat(2,1fr);gap:3px 10px;font-size:.72rem;color:var(--text2)}' +
    '.mt-act-n{margin-top:.45rem;font-size:.7rem;color:var(--text2)}.mt-act-n b{color:var(--text)}' +
    '.mt-faille{margin-bottom:12px;border-color:rgba(244,63,94,.55)!important;background:linear-gradient(135deg,rgba(244,63,94,.12),rgba(139,92,246,.1))!important}' +
    '.mt-f-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:.35rem}' +
    '.mt-f-tag{font-size:.68rem;font-weight:800;color:#fb7185;letter-spacing:.04em}.mt-f-tag.ok{color:#22c55e}' +
    '.mt-f-time{font-family:\'DM Mono\',monospace;font-size:.74rem;color:#fbbf24}' +
    '.mt-f-name{font-size:.95rem;font-weight:700;margin-bottom:.2rem}' +
    '.mt-f-rew{font-size:.72rem;color:#fbbf24;margin-bottom:.6rem}' +
    '.mt-f-note{font-size:.66rem;color:var(--muted);text-align:center;margin-top:.3rem}' +
    '.mt-rep{margin:.6rem .9rem .9rem;padding-top:.6rem;border-top:1px solid var(--border)}' +
    '.mt-rep-t{font-size:.68rem;font-weight:700;color:var(--text2);margin-bottom:.35rem}' +
    '.mt-rep-g{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.72rem;color:var(--text2)}';
  document.head.appendChild(st);
})();
