// ══════════════════════════════════════════════
// BALANCE.JS — Équilibrage du jeu (d'après la simulation d'une année complète)
//  1. Nouveaux seuils de rang
//  2. Coût des niveaux d'attribut plus doux
//  3. Passifs de rang non rétroactifs (ils comptent à partir du jour où tu obtiens le rang)
//  4. PA renforcés pour les attributs sans habitude quotidienne (social, mental, exécution, nutrition)
//  5. Portails rouges : les donjons rares de 48 à 72 h
// À charger APRÈS meta.js et AVANT app.js.
// ══════════════════════════════════════════════

// ── 1. Seuils de rang ──
const BAL_THRESHOLDS = [0, 5000, 15000, 35000, 65000, 110000, 170000, 240000];
RANKS.forEach((r, i) => { r.min = BAL_THRESHOLDS[i]; r.max = (i + 1 < BAL_THRESHOLDS.length) ? BAL_THRESHOLDS[i + 1] : Infinity; });

// ── 2. Coût d'un niveau d'attribut ──
function levelCost(n) { return Math.max(8, Math.round(2 * Math.pow(n, 1.4))); }

// ── 3. Dates d'obtention des rangs (pour des passifs non rétroactifs) ──
const BAL_ORDER = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
function balRankDates() { try { return JSON.parse(localStorage.getItem('ht_rank_dates') || '{}'); } catch (e) { return {}; } }
const _balOrigSaveRank = S.saveLastRank;
S.saveLastRank = function (v) {
  _balOrigSaveRank.call(S, v);
  const idx = BAL_ORDER.indexOf(v);
  if (idx < 1) return;
  const dates = balRankDates();
  for (let i = 1; i <= idx; i++) if (!dates[BAL_ORDER[i]]) dates[BAL_ORDER[i]] = (window.__balToday || toDay());
  localStorage.setItem('ht_rank_dates', JSON.stringify(dates));
};
function balWithRank(letter, fn) {
  const saved = S.lastRank;
  S.lastRank = () => letter;
  try { return fn(); } finally { S.lastRank = saved; }
}
function balWithData(filterFn, fn) {
  const saved = allData, f = {};
  Object.keys(saved).forEach(d => { if (filterFn(d)) f[d] = saved[d]; });
  allData = f;
  try { return fn(); } finally { allData = saved; }
}

// ── PD : les passifs B (élan), A (+2 PD par habitude) et S (séries doublées) comptent depuis la date du rang ──
const _balOrigXP = computeXP;
computeXP = function () {
  const idx = BAL_ORDER.indexOf(S.lastRank());
  let total;
  if (idx < 3) total = _balOrigXP.apply(this, arguments);
  else {
    const base = balWithRank('E', () => _balOrigXP.apply(this, arguments));
    const dts = balRankDates(), paused = loadPause();
    let extra = 0;
    if (idx >= 3) { const dB = dts.B || '0000'; extra += balWithData(d => d >= dB, () => computeMomentumBonus()); }
    if (idx >= 4) {
      const dA = dts.A || '0000';
      Object.keys(allData).forEach(d => { if (d >= dA && !paused[d]) extra += 2 * scoreDay(d); });
    }
    if (idx >= 5) {
      const dS = dts.S || '0000';
      let run = 0;
      Object.keys(allData).filter(d => !paused[d]).sort().forEach(d => {
        if (isPerfect(d)) run++; else run = 0;
        if (d < dS) return;
        if (run > 0 && run % 7 === 0) extra += 300;
        if (run === 30) extra += 1000;
        if (run === 100) extra += 5000;
      });
    }
    total = base + extra;
  }
  // Portails rouges : PD gagnés, pénalités subies
  balPortails().forEach(p => { if (p.state === 'done') total += p.pd || 0; else if (p.state === 'expired') total -= p.penalty || 0; });
  return Math.max(0, total);
};

// ── PA : passif A (+2 PA par habitude) non rétroactif, et renforts d'attributs ──
const BAL_BOOST = { social: 2.0, mental: 1.4, execution: 1.4, nutrition: 1.3 };
const _balOrigSubPA = computeSubPA;
computeSubPA = function () {
  const idx = BAL_ORDER.indexOf(S.lastRank());
  let pa;
  if (idx < 4) pa = _balOrigSubPA.apply(this, arguments);
  else {
    pa = balWithRank('E', () => _balOrigSubPA.apply(this, arguments));
    const dA = balRankDates().A || '0000';
    const withP = balWithData(d => d >= dA, () => _balOrigSubPA.apply(this, arguments));
    const without = balWithData(d => d >= dA, () => balWithRank('E', () => _balOrigSubPA.apply(this, arguments)));
    Object.keys(withP).forEach(k => { pa[k] = (pa[k] || 0) + ((withP[k] || 0) - (without[k] || 0)); });
  }
  // Renforts : on ajoute la part supplémentaire pour les quêtes, boss, failles et portails de ces attributs
  const add = (attrId, basePA) => {
    const f = BAL_BOOST[attrId]; if (!f || !basePA) return;
    const attr = ATTRIBUTES.find(a => a.id === attrId); if (!attr) return;
    const per = Math.floor(Math.round(basePA * (f - 1)) / attr.subs.length);     // arrondi avant la division (évite les erreurs de virgule)
    attr.subs.forEach(s => { pa[s.id] = (pa[s.id] || 0) + per; });
  };
  const quests = getQuests();
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !/^qw\d+_\d+__/.test(k)) continue;
    let v; try { v = JSON.parse(localStorage.getItem(k)); } catch (e) { continue; }
    if (!v || v.state !== 'done') continue;
    const q = quests.find(x => x.n === k.split('__')[1]);
    if (q) add(q.a, QUEST_PA_BY_DIFF[q.diff] || 0);
  }
  const bd = S.boss();
  getBosses().forEach(b => { const rec = bd['w' + b.week + '_' + getWY(habitShift(habitWeekStart(GAME_START), 7 * (b.week - 1)))]; if (rec && rec.declared === 'won') add(b.a, BOSS_PA_BY_DIFF[b.d] || 60); });
  metaLoadFailles().forEach(f => { if (f.state === 'done') add(f.a, f.pa); });
  balPortails().forEach(p => { if (p.state === 'done') {
    const attr = ATTRIBUTES.find(a => a.id === p.a);
    if (attr) { const per = Math.floor((p.pa || 0) / attr.subs.length); attr.subs.forEach(s => { pa[s.id] = (pa[s.id] || 0) + per; }); }
    add(p.a, p.pa);
  } });
  return pa;
};

// ──────────────────────────────────────────────
// 5. Portails rouges
// ──────────────────────────────────────────────
const PORTAILS_KEY = 'ht_portails';
const PORTAIL_GAP_DAYS = 21;       // au moins 21 jours entre deux portails
const PORTAIL_PENALTY = 250;       // PD perdus si le portail se referme sur toi
const PORTAILS = [
  { a: 'physique', n: 'Le Donjon de l\'Endurance', h: 72, pa: 180, pd: 700, t: ['10 km de course ou de marche rapide', '100 pompes (en plusieurs séries)', '3 séances de sport en 72 h'] },
  { a: 'physique', n: 'Le Donjon du Fer', h: 72, pa: 180, pd: 700, t: ['3 séances de force', '50 tractions cumulées', '30 minutes de mobilité'] },
  { a: 'mental', n: 'Le Donjon du Silence', h: 72, pa: 200, pd: 800, t: ['24 h sans écrans de loisir', '1 h de marche sans téléphone', 'Écrire une page sur ce que tu as ressenti'] },
  { a: 'intelligence', n: 'Le Donjon du Savoir', h: 72, pa: 180, pd: 700, t: ['3 fiches Skill dans 3 catégories différentes', '1 chapitre d\'un livre résumé en une page', 'Expliquer ce que tu as appris à quelqu\'un'] },
  { a: 'intelligence', n: 'Le Donjon des Échecs', h: 72, pa: 160, pd: 650, t: ['30 puzzles tactiques', '3 parties jouées et analysées', 'Résumer une ouverture avec ses idées clés'] },
  { a: 'spiritualite', n: 'Le Donjon de la Foi', h: 72, pa: 200, pd: 800, t: ['2 juzz de plus que d\'habitude', 'Tahajjud 2 nuits', 'Une aumône et un service rendu'] },
  { a: 'nutrition', n: 'Le Donjon du Fourneau', h: 72, pa: 160, pd: 650, t: ['Zéro sucre ajouté pendant 72 h', '3 repas complets faits maison', 'Préparer tes repas pour le lendemain 3 soirs de suite'] },
  { a: 'social', n: 'Le Donjon du Lien', h: 72, pa: 220, pd: 800, t: ['Appeler 3 personnes que tu négliges', 'Inviter quelqu\'un à partager un repas ou un thé', 'Rendre un service sans qu\'on te le demande'] },
  { a: 'execution', n: 'Le Donjon de l\'Atelier', h: 72, pa: 200, pd: 800, t: ['Terminer une tâche administrative en retard', '4 h de travail concentré sur ton projet', 'Envoyer ou publier ce que tu repousses'] },
  { a: 'execution', n: 'Le Donjon de l\'Argent', h: 72, pa: 180, pd: 700, t: ['Faire le point complet sur ton budget', 'Mettre de côté un montant décidé à l\'avance', 'Rédiger une offre ou un devis'] },
  { a: 'discipline', n: 'Le Donjon de la Volonté', h: 72, pa: 200, pd: 800, t: ['3 réveils sans snooze', 'Zéro réseau social pendant 72 h', '8 habitudes sur 10 minimum chaque jour'] },
  { a: 'discipline', n: 'Le Donjon du Rituel', h: 48, pa: 160, pd: 650, t: ['Routine du matin complète 2 jours', 'Planifier les 3 jours suivants par écrit', 'Ranger ton espace de vie et de travail'] },
];
function balPortails() { try { const a = JSON.parse(localStorage.getItem(PORTAILS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function balSavePortails(a) { localStorage.setItem(PORTAILS_KEY, JSON.stringify(a)); }
function balOpenPortail() { return balPortails().find(p => p.state === 'open') || null; }

function balPortailTick(force) {
  const now = Date.now(), today = toDay();
  const list = balPortails();
  let changed = false;
  list.forEach(p => { if (p.state === 'open' && now >= p.expires) { p.state = 'expired'; changed = true; } });
  const hour = new Date().getHours();
  if (!list.some(p => p.state === 'open') && today >= habitShift(GAME_START, 14) && (force || (hour >= 8 && hour < 21))) {
    const last = list.length ? list.map(p => p.date).sort().pop() : null;
    const gapOk = !last || metaDaysBetween(last, today) >= PORTAIL_GAP_DAYS;
    if (gapOk && (force || metaHash(today + 'portail') % 100 < 30)) {
      const recent = list.slice(-3).map(p => p.n);
      const pool = PORTAILS.filter(x => recent.indexOf(x.n) === -1);
      const pick = pool[metaHash(today + 'gate' + list.length) % pool.length];
      list.push({ id: 'p' + now.toString(36), date: today, n: pick.n, a: pick.a, t: pick.t, checks: [], pa: pick.pa, pd: pick.pd, penalty: PORTAIL_PENALTY, opened: now, expires: now + pick.h * 3600000, state: 'open' });
      changed = true;
    }
  }
  if (changed) balSavePortails(list);
  return changed;
}
// Pendant qu'un portail est ouvert, aucune nouvelle faille n'apparaît
const _balOrigFailleTick = metaFailleTick;
metaFailleTick = function (force) {
  if (!balOpenPortail()) return _balOrigFailleTick(force);
  const list = metaLoadFailles(); let ch = false;
  list.forEach(f => { if (f.state === 'open' && Date.now() >= f.expires) { f.state = 'expired'; ch = true; } });
  if (ch) metaSaveFailles(list);
  return ch;
};

function balTogglePortailTask(id, i) {
  const list = balPortails(), p = list.find(x => x.id === id);
  if (!p || p.state !== 'open' || Date.now() >= p.expires) { balRenderPortail(); return; }
  const k = p.checks.indexOf(i);
  if (k > -1) p.checks.splice(k, 1); else p.checks.push(i);
  if (p.checks.length === p.t.length) { p.state = 'done'; p.doneAt = Date.now(); }
  balSavePortails(list);
  renderToday();
  if (p.state === 'done') { try { checkAwakening(); } catch (e) {} }
}
function balRenderPortail() {
  const tab = document.getElementById('tab-today');
  if (!tab) return;
  let card = document.getElementById('bal-portail');
  const today = toDay(), list = balPortails();
  const open = list.find(p => p.state === 'open');
  const recent = list.filter(p => (p.state === 'done' && p.date <= today && (p.doneAt ? new Date(p.doneAt).toISOString().slice(0, 10) >= habitShift(today, -1) : true)) || (p.state === 'expired' && p.expires > Date.now() - 86400000)).pop();
  const show = open || recent;
  if (!show) { if (card) card.style.display = 'none'; return; }
  if (!card) {
    card = document.createElement('div');
    card.id = 'bal-portail';
    card.className = 'card bal-portail';
    const sys = document.getElementById('system-msg');
    let anchor = sys; while (anchor && anchor.parentElement !== tab) anchor = anchor.parentElement;
    tab.insertBefore(card, anchor ? anchor.nextSibling : tab.firstChild);
  }
  const fl = document.getElementById('meta-faille');
  if (fl && fl.parentElement === tab && card.compareDocumentPosition(fl) & Node.DOCUMENT_POSITION_PRECEDING) tab.insertBefore(card, fl);   // le portail passe avant les failles
  card.style.display = '';
  card.style.order = 2;
  const attr = ATTRIBUTES.find(a => a.id === show.a);
  const rew = '+' + show.pa + ' PA' + (attr ? ' ' + attr.emoji + ' ' + attr.name : '') + ' · +' + show.pd + ' PD';
  if (open) {
    card.innerHTML =
      '<div class="bp-top"><span class="bp-tag">🔴 PORTAIL ROUGE</span><span class="bp-time" id="bp-time">' + metaFmtLeft(open.expires - Date.now()) + '</span></div>' +
      '<div class="bp-name">' + fxEsc(open.n) + '</div>' +
      '<div class="bp-warn">Impossible de le fuir : referme-le avant la fin du temps.</div>' +
      open.t.map((t, i) => {
        const on = open.checks.indexOf(i) > -1;
        return '<button type="button" class="bp-task' + (on ? ' done' : '') + '" data-i="' + i + '" aria-pressed="' + on + '"><span class="bp-box">' + (on ? '✓' : '') + '</span><span>' + fxEsc(t) + '</span></button>';
      }).join('') +
      '<div class="bp-rew">Récompense : ' + rew + '</div>' +
      '<div class="bp-pen">Si le portail se referme sur toi : −' + open.penalty + ' PD</div>';
    card.querySelectorAll('.bp-task').forEach(b => b.addEventListener('click', () => balTogglePortailTask(open.id, parseInt(b.dataset.i, 10))));
  } else if (show.state === 'done') {
    card.innerHTML = '<div class="bp-top"><span class="bp-tag ok">✅ PORTAIL REFERMÉ</span></div><div class="bp-name">' + fxEsc(show.n) + '</div><div class="bp-rew">' + rew + '</div>';
  } else {
    card.innerHTML = '<div class="bp-top"><span class="bp-tag">💀 LE PORTAIL S\'EST REFERMÉ SUR TOI</span></div><div class="bp-name">' + fxEsc(show.n) + '</div><div class="bp-pen">−' + show.penalty + ' PD. Le prochain sera pour toi.</div>';
  }
}

// ── Badges et titre des portails ──
const _balOrigBadges = getBadges;
getBadges = function () {
  const n = balPortails().filter(p => p.state === 'done').length;
  return _balOrigBadges.apply(this, arguments).concat([
    { cat: '🔴 Portails rouges' },
    { e: '🔴', n: 'Premier Portail', h: 'Refermer 1 portail rouge', ok: n >= 1 },
    { e: '⛓️', n: 'Chasseur de Portails', h: 'Refermer 3 portails rouges', ok: n >= 3 },
    { e: '👑', n: 'Maître des Donjons', h: 'Refermer 6 portails rouges', ok: n >= 6 },
  ]);
};
if (!TITLES.some(x => x.id === 'chasseur_portails')) TITLES.push({ id: 'chasseur_portails', name: 'Chasseur de Portails', condition: () => balPortails().filter(p => p.state === 'done').length >= 3 });

// ── Branchements ──
const _balOrigToday = renderToday;
renderToday = function () {
  _balOrigToday();
  try { balPortailTick(); balRenderPortail(); } catch (e) {}
};
setInterval(() => {
  try {
    const changed = balPortailTick();
    const o = balOpenPortail(), t = document.getElementById('bp-time');
    if (changed) { renderToday(); } else if (t && o) t.textContent = metaFmtLeft(o.expires - Date.now());
  } catch (e) {}
}, 30000);

(function () {
  const st = document.createElement('style');
  st.textContent =
    '.bal-portail{margin-bottom:12px;border-color:rgba(239,68,68,.75)!important;background:linear-gradient(135deg,rgba(127,29,29,.35),rgba(30,10,20,.7))!important;box-shadow:0 0 28px rgba(239,68,68,.22)!important}' +
    '.bp-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:.3rem}' +
    '.bp-tag{font-size:.7rem;font-weight:800;color:#f87171;letter-spacing:.05em}.bp-tag.ok{color:#22c55e}' +
    '.bp-time{font-family:\'DM Mono\',monospace;font-size:.78rem;color:#fbbf24}' +
    '.bp-name{font-size:1rem;font-weight:700;margin-bottom:.15rem}' +
    '.bp-warn{font-size:.68rem;color:#fca5a5;margin-bottom:.6rem}' +
    '.bp-task{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin-bottom:6px;padding:.55rem .75rem;text-align:left;font:inherit;font-size:.8rem;color:var(--text);background:rgba(0,0,0,.28);border:1px solid rgba(239,68,68,.4);border-radius:10px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.bp-task.done{border-color:rgba(34,197,94,.55);background:rgba(34,197,94,.1)}.bp-task.done span:last-child{text-decoration:line-through;color:var(--text2)}' +
    '.bp-box{flex:0 0 22px;height:22px;border-radius:6px;border:2px solid rgba(248,113,113,.7);display:flex;align-items:center;justify-content:center;font-weight:700;color:#22c55e}' +
    '.bp-task.done .bp-box{border-color:#22c55e}' +
    '.bp-rew{font-size:.74rem;color:#fbbf24;margin-top:.4rem}' +
    '.bp-pen{font-size:.7rem;color:#fca5a5;margin-top:.2rem}';
  document.head.appendChild(st);
})();
