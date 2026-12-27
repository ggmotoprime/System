// ══════════════════════════════════════════════
// EXTRAS.JS — App installable sur l'écran d'accueil + mise à jour du Guide
// À charger APRÈS sync.js et AVANT app.js.
// ══════════════════════════════════════════════

// ── 1. Mode hors ligne (service worker) ──
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}

// ── 2. App installée : on laisse la place à l'encoche et au bas de l'écran ──
(function () {
  const st = document.createElement('style');
  st.textContent =
    '@media (display-mode: standalone){' +
      'body{padding-top:env(safe-area-inset-top,0px)}' +
      '.subnav{top:env(safe-area-inset-top,0px)}' +
    '}' +
    '.guide-quick p{margin:.35rem 0;font-size:.8rem;line-height:1.5;color:var(--text2)}' +
    '.guide-quick b{color:var(--text)}';
  document.head.appendChild(st);
})();

// ── 3. Guide : section « Prise en main » + corrections de texte ──
function guideFixTexts(root) {
  // Pushup → Pull up (texte seulement, sans casser les boutons)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => { if (n.nodeValue.indexOf('Pushup') !== -1) n.nodeValue = n.nodeValue.replace(/Pushup/g, 'Pull up'); });

  // Récompenses des boss : on aligne le tableau sur la vraie liste de boss
  const MAP = {
    'Commune':    ['Boss Normal vaincu', '+400 PD'],
    'Rare':       ['Boss Difficile vaincu', '+700 PD'],
    'Épique':     ['Boss Extrême vaincu', '+1 000 PD'],
    'Légendaire': ['Boss Légendaire vaincu', '+1 500 PD (2 000 pour Ramadan)'],
    'Mythique':   ['Boss Mythique vaincu', '+3 000 PD'],
  };
  root.querySelectorAll('.guide-table tr').forEach(tr => {
    const tds = tr.querySelectorAll('td');
    if (tds.length < 2) return;
    const m = /^Boss (Commune|Rare|Épique|Légendaire|Mythique) vaincu$/.exec(tds[0].textContent.trim());
    if (!m) return;
    tds[0].textContent = MAP[m[1]][0];                      // nouveau nom de difficulté
    const chip = tds[1].querySelector('.guide-chip');
    if (chip && chip.classList.contains('pd-chip')) chip.textContent = MAP[m[1]][1];   // seulement les PD ; les PA ne changent pas
  });
}

function guideQuickStart() {
  const sec = document.createElement('div');
  sec.className = 'guide-section guide-quick';
  sec.innerHTML =
    '<h3>🚀 Prise en main</h3>' +
    '<p><b>Aujourd\'hui</b> : tape une habitude pour la cocher. Les boutons Aujourd\'hui / Hier / Avant-hier corrigent un oubli. Il faut au moins 7 habitudes sur 10 pour valider le seuil du jour.</p>' +
    '<p><b>Pull up</b> : l\'objectif part de 7 par jour et monte de +1 chaque lundi, avec une semaine de décharge toutes les 4 semaines. Tape pour compter tes séries (+1, +5, +10).</p>' +
    '<p><b>Sport</b> : 5 séances par semaine visées. Tu peux poser 2 jours de repos par semaine (lundi → dimanche) qui valident la journée ; le 3ᵉ ne compte pas.</p>' +
    '<p><b>Coran</b> : 1 tap = 1 juzz. L\'app te dit quel est ton juzz du jour et compte tes lectures complètes.</p>' +
    '<p><b>Skill</b> : apprends une chose nouvelle et note-la dans une fiche. <b>Chess</b> : une partie jouée et analysée, avec la leçon écrite. Tout est rangé dans le <b>Carnet</b> (Plus → Carnet).</p>' +
    '<p><b>Missions</b> : le boss de la semaine (une checklist à cocher) et les quêtes. Un <b>boss raté</b> retire des PD. Une <b>quête</b> est un effort limité dans le temps (100 pompes, 7 jours sans sucre…) ; un <b>skill</b> est une compétence durable (savoir faire un muscle-up, connaître ses droits…).</p>' +
    '<p><b>Perso</b> : tes attributs (avec le radar), tes skills, tes titres et tes badges. <b>Progrès</b> : statistiques, chroniques, registre du dimanche et contrat du lundi.</p>' +
    '<p><b>Plus</b> : boutique, carnet, mode édition, <b>synchronisation</b> entre appareils et <b>sauvegarde</b> dans un fichier. Fais une sauvegarde de temps en temps : une pastille orange te le rappelle.</p>' +
    '<p><b>Installer l\'app sur iPhone</b> : ouvre le site dans Safari, appuie sur le bouton Partager, puis « Sur l\'écran d\'accueil ».</p>';
  return sec;
}

const _extrasOrigRenderGuide = renderGuide;
renderGuide = function () {
  _extrasOrigRenderGuide();
  const root = document.getElementById('guide-content');
  if (!root) return;
  try {
    guideFixTexts(root);
    if (!root.querySelector('.guide-quick')) {
      const first = root.firstElementChild;
      if (first && first.nextSibling) root.insertBefore(guideQuickStart(), first.nextSibling);
      else root.appendChild(guideQuickStart());
    }
  } catch (e) {}
};
