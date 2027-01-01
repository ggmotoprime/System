// ══════════════════════════════════════════════
// FIXES.JS — Correctifs du lot 1 (audit)
//  1. Passage à minuit : l'app change de jour toute seule, jamais d'écriture sur la veille
//  2. Guide : tableau des rangs à jour (nouveaux seuils, semaine d'arrivée estimée)
//  3. Carte du boss : le boss consulté n'est mémorisé que pour la journée
//  4. Textes personnalisés nettoyés (plus de code exécuté depuis un nom ou une note)
// À charger EN DERNIER, juste avant app.js.
// ══════════════════════════════════════════════

// ──────────────────────────────────────────────
// 1. Passage à minuit
// ──────────────────────────────────────────────
let fixLastDay = toDay();

function fixCheckRollover() {
  const t = toDay();
  if (t === fixLastDay) return false;
  fixLastDay = t;
  habitEditDate = null;                                   // « Hier » d'hier n'a plus de sens
  try {
    rebuildAllData();
    const active = document.querySelector('.tab-content.active');
    renderToday();
    renderBoss(t);
    renderQuests(t);
    if (active && active.id && active.id !== 'tab-today') switchTab(active.id.replace('tab-', ''));
    try { checkAwakening(); } catch (e) {}
  } catch (e) {}
  return true;
}
// Si le jour a changé depuis l'affichage, le toucher sert à rafraîchir (jamais à écrire sur la veille)
document.addEventListener('click', function (e) {
  if (toDay() !== fixLastDay) {
    e.stopPropagation(); e.preventDefault();
    fixCheckRollover();
  }
}, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) fixCheckRollover(); });
window.addEventListener('focus', fixCheckRollover);
window.addEventListener('pageshow', fixCheckRollover);
setInterval(fixCheckRollover, 30000);
// Chaque affichage de l'écran Aujourd'hui confirme le jour courant
const _fixOrigToday = renderToday;
renderToday = function () { fixLastDay = toDay(); _fixOrigToday.apply(this, arguments); };

// ──────────────────────────────────────────────
// 3. Boss consulté : valable pour la journée seulement
// ──────────────────────────────────────────────
if (typeof SYNC_EXCLUDE !== 'undefined') { SYNC_EXCLUDE.push('ht_boss_wn', 'ht_boss_wn_day'); }   // propre à chaque appareil
const _fixOrigBoss = renderBoss;
renderBoss = function (today) {
  if (localStorage.getItem('ht_boss_wn_day') !== today) {
    localStorage.removeItem('ht_boss_wn');
    localStorage.setItem('ht_boss_wn_day', today);
  }
  return _fixOrigBoss.apply(this, arguments);
};

// ──────────────────────────────────────────────
// 4. Textes personnalisés : on retire les balises HTML, les < > restants et les guillemets doubles (opération répétable sans effet de bord)
// ──────────────────────────────────────────────
function fixClean(v) {
  if (typeof v === 'string') return v.replace(/<\/?[a-zA-Z][^>]*>/g, '').replace(/[<>]/g, '').replace(/"/g, '\'');   // retire les balises, puis tout < > restant
  if (Array.isArray(v)) return v.map(fixClean);
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[k] = fixClean(v[k]); }); return o; }
  return v;
}
['customBosses', 'customQuests', 'customBonuses', 'customMaluses', 'customSkillCats', 'chronicles', 'tx', 'malus'].forEach(name => {
  const orig = S[name];
  if (typeof orig !== 'function') return;
  S[name] = function () { return fixClean(orig.apply(S, arguments)); };
});

// ──────────────────────────────────────────────
// 2. Guide : tableau « Temps estimé pour atteindre chaque rang »
// Semaine d'arrivée tirée de la simulation d'une année (habitudes, boss, quêtes, failles, portails)
// ──────────────────────────────────────────────
const FIX_RANK_WEEKS = [   // [Moyen 7/10, Sérieux 9/10, Parfait 10/10]
  ['S4', 'S3', 'S2'], ['S10', 'S6', 'S4'], ['S24', 'S11', 'S9'], ['S42', 'S20', 'S15'],
  ['> 1 an', 'S34', 'S24'], ['> 1 an', 'S49', 'S37'], ['> 1 an', '> 1 an', 'S50'],
];
function fixFixGuideRanks(root) {
  const table = [...root.querySelectorAll('.guide-table')].find(t => /PD requis/.test(t.textContent));
  if (!table) return;
  const rows = [...table.querySelectorAll('tr')].filter(tr => tr.querySelectorAll('td').length >= 5);
  rows.forEach((tr, i) => {
    const tds = tr.querySelectorAll('td');
    if (!RANKS[i + 1] || !FIX_RANK_WEEKS[i]) return;
    tds[1].textContent = RANKS[i + 1].min.toLocaleString('fr-FR');
    for (let k = 0; k < 3; k++) tds[2 + k].textContent = FIX_RANK_WEEKS[i][k];
  });
  const h3 = table.parentElement && table.parentElement.querySelector('h3');
  if (h3) h3.textContent = '📅 Semaine estimée pour atteindre chaque rang';
  const note = table.nextElementSibling;
  if (note) note.textContent = '💡 Simulation d\'une année complète avec habitudes, boss, quêtes, failles et portails rouges. Moyen = 7 habitudes par jour, Sérieux = 9 par jour, Parfait = 10/10 chaque jour. « S24 » = semaine 24 du jeu. Les passifs de rang comptent à partir du jour où tu obtiens le rang.';
}
const _fixOrigGuide = renderGuide;
renderGuide = function () {
  _fixOrigGuide();
  try { const root = document.getElementById('guide-content'); if (root) fixFixGuideRanks(root); } catch (e) {}
};
