// ══════════════════════════════════════════════
// FX.JS — Écran Aujourd'hui allégé, message du Système en machine à écrire,
// barres lumineuses, transitions entre onglets, radar des 8 attributs.
// À charger APRÈS nav.js et AVANT app.js.
// ══════════════════════════════════════════════

const FX_REDUCED = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

// ── 1. Écran Aujourd'hui : l'essentiel d'abord, le reste replié ──
function fxLayoutToday() {
  const tab = document.getElementById('tab-today');
  if (!tab || tab.dataset.fxLayout) return;
  const topOf = el => { while (el && el.parentElement !== tab) el = el.parentElement; return el; };
  const byId = id => { const e = document.getElementById(id); return e ? topOf(e) : null; };

  const order = [];
  const put = (node, n) => { if (node) order.push([node, n]); };
  const bar = tab.querySelector('.top-bar');
  put(bar, 0);
  put(byId('system-msg'), 1);
  put(byId('sequelles-container'), 2);
  put(byId('today-chips'), 3);          // anneau + habitudes du jour
  put(byId('threshold-banner'), 4);
  put(byId('boss-card'), 5);
  put(byId('quest-list'), 6);           // quêtes de la semaine

  // Détails repliés : saison, prophétie, progression annuelle
  const details = document.createElement('details');
  details.id = 'fx-more';
  details.className = 'fx-more';
  details.innerHTML = '<summary>📈 Progression, saison et prophétie</summary><div class="fx-more-body"></div>';
  const body = details.querySelector('.fx-more-body');
  ['season-banner', 'prophecy-banner'].forEach(id => { const e = document.getElementById(id); if (e) body.appendChild(e); });
  const xp = document.getElementById('xp-bar');
  const xpCard = xp ? xp.closest('.xp-card, .card') : null;
  if (xpCard) body.appendChild(xpCard);
  tab.appendChild(details);
  put(details, 7);

  Array.prototype.forEach.call(tab.children, c => { c.style.order = 8; });   // ce qui n'est pas prévu va en bas
  order.forEach(([node, n]) => { node.style.order = n; });
  tab.dataset.fxLayout = '1';
  tab.classList.add('fx-flex');
}

// ── 2. Message du Système en machine à écrire ──
let fxLastMsg = '';
let fxTypeGen = 0;
function fxFinishTyping() { fxTypeGen++; }   // utilisé aussi par les tests
const _fxOrigSystemMsg = renderSystemMsg;
renderSystemMsg = function (t) {
  _fxOrigSystemMsg(t);
  const el = document.getElementById('system-msg');
  if (!el) return;
  const full = el.textContent;
  if (full === fxLastMsg || FX_REDUCED) { fxLastMsg = full; return; }   // même message : pas de réanimation
  fxLastMsg = full;
  const gen = ++fxTypeGen;
  const label = el.querySelector('.system-label');
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) { const n = walker.currentNode; if (!label || !label.contains(n)) nodes.push([n, n.nodeValue]); }
  const total = nodes.reduce((a, x) => a + x[1].length, 0);
  if (!total) return;
  nodes.forEach(x => { x[0].nodeValue = ''; });
  const cursor = document.createElement('span');
  cursor.className = 'fx-cursor';
  el.appendChild(cursor);
  const step = Math.max(1, Math.ceil(total / 70));   // 70 images maximum, environ 1,2 s
  let shown = 0;
  const tick = () => {
    if (gen !== fxTypeGen) return;               // un autre message a pris le relais
    shown = Math.min(total, shown + step);
    let left = shown;
    nodes.forEach(x => { const n = Math.min(left, x[1].length); x[0].nodeValue = x[1].slice(0, n); left -= n; });
    if (shown < total) setTimeout(tick, 16);
    else cursor.remove();
  };
  tick();
};

// ── 3. Radar des 8 attributs (Perso → Attributs) ──
let fxRadar = null;
function fxDrawRadar() {
  const grid = document.getElementById('attr-grid');
  if (!grid || typeof Chart === 'undefined') return;
  let box = document.getElementById('fx-radar-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'fx-radar-box';
    box.className = 'card fx-radar-box';
    box.innerHTML = '<div class="card-title">Ton profil</div><div class="fx-radar-wrap"><canvas id="fx-radar" aria-label="Radar des 8 attributs" role="img"></canvas></div>';
    grid.parentNode.insertBefore(box, grid);
  }
  const { attr } = computeAttrPA();
  const levels = ATTRIBUTES.map(a => paToLevel(attr[a.id] || 0));
  const labels = ATTRIBUTES.map(a => a.emoji + ' ' + a.name);
  const top = Math.max.apply(null, levels);
  const max = Math.max(20, Math.ceil((top + 5) / 10) * 10);
  const cs = getComputedStyle(document.documentElement);
  const accent = cs.getPropertyValue('--accent').trim() || '#3aa8ff';
  const text2 = cs.getPropertyValue('--text2').trim() || '#8ea6c4';
  const grid2 = 'rgba(120,160,220,.18)';
  if (fxRadar) { try { fxRadar.destroy(); } catch (e) {} fxRadar = null; }
  const cv = document.getElementById('fx-radar');
  if (!cv) return;
  fxRadar = new Chart(cv.getContext('2d'), {
    type: 'radar',
    data: { labels: labels, datasets: [{ label: 'Niveau', data: levels, backgroundColor: 'rgba(58,168,255,.18)', borderColor: accent, borderWidth: 2, pointBackgroundColor: accent, pointRadius: 3 }] },
    options: {
      responsive: true, maintainAspectRatio: true,
      animation: { duration: FX_REDUCED ? 0 : 700 },
      plugins: { legend: { display: false } },
      scales: { r: { min: 0, max: max, ticks: { display: false, stepSize: max / 4 }, grid: { color: grid2 }, angleLines: { color: grid2 }, pointLabels: { color: text2, font: { size: 11 } } } }
    }
  });
}
const _fxOrigRenderAttr = renderAttr;
renderAttr = function () {
  _fxOrigRenderAttr();
  try { fxDrawRadar(); } catch (e) {}
};

// ── 4. Mise en route ──
function fxInit() { fxLayoutToday(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fxInit); else fxInit();

// ── 5. Styles ──
(function () {
  const st = document.createElement('style');
  st.textContent =
    /* Aujourd'hui : colonne flexible, ordre contrôlé par JS */
    '#tab-today.active.fx-flex{display:flex;flex-direction:column}' +
    '.fx-more{margin:12px 0 4px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}' +
    '.fx-more>summary{cursor:pointer;list-style:none;padding:.85rem 1rem;min-height:44px;display:flex;align-items:center;font-size:.8rem;font-weight:600;color:var(--text2)}' +
    '.fx-more>summary::-webkit-details-marker{display:none}' +
    '.fx-more>summary::after{content:"▾";margin-left:auto;transition:transform .2s}' +
    '.fx-more[open]>summary::after{transform:rotate(180deg)}' +
    '.fx-more-body{padding:0 .6rem .6rem}' +
    '.fx-more-body>*{margin-left:0;margin-right:0}' +
    /* machine à écrire */
    '.fx-cursor{display:inline-block;width:.55ch;height:1.05em;margin-left:2px;vertical-align:-2px;background:var(--accent);animation:fxBlink .8s steps(1) infinite}' +
    '@keyframes fxBlink{50%{opacity:0}}' +
    /* barres lumineuses */
    '.xp-bar,.attr-bar-fill,.boss-hp-fill,.sub-bar-fill{position:relative;box-shadow:0 0 10px rgba(58,168,255,.45);transform-origin:left center}' +
    '.xp-bar::after,.attr-bar-fill::after,.boss-hp-fill::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);transform:translateX(-100%);animation:fxSheen 3.2s ease-in-out infinite}' +
    '@keyframes fxSheen{60%,100%{transform:translateX(100%)}}' +
    '.attr-bar-fill,.boss-hp-fill{animation:fxBarIn .9s cubic-bezier(.2,.7,.2,1) both}' +
    '@keyframes fxBarIn{from{transform:scaleX(0)}to{transform:scaleX(1)}}' +
    /* transitions entre onglets */
    '.tab-content.active{animation:fxTabIn .22s ease-out}' +
    '@keyframes fxTabIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    /* radar */
    '.fx-radar-box{margin-bottom:12px}' +
    '.fx-radar-wrap{max-width:380px;margin:0 auto}' +
    '@media (prefers-reduced-motion:reduce){' +
      '.xp-bar::after,.attr-bar-fill::after,.boss-hp-fill::after{animation:none;display:none}' +
      '.attr-bar-fill,.boss-hp-fill,.tab-content.active{animation:none}' +
      '.fx-cursor{animation:none}' +
    '}';
  document.head.appendChild(st);
})();
