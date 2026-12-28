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

// ── 3b. Info-bulle des boss : survol (souris) ou toucher (doigt) ──
const FX_DIFF_COL = { Normale: '#22c55e', Difficile: '#f97316', Extreme: '#ef4444', Legendaire: '#fbbf24', Mythique: '#a78bfa' };
const FX_DIFF_LBL = { Extreme: 'Extrême', Legendaire: 'Légendaire' };
function fxEsc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function fxBossOf(week) { return getBosses().find(b => b.week === week) || null; }
function fxWeekRange(week) {
  const a = new Date(habitWeekStart(GAME_START) + 'T12:00:00'); a.setDate(a.getDate() + 7 * (week - 1));
  const b = new Date(a); b.setDate(b.getDate() + 6);
  const f = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return f(a) + ' → ' + f(b);
}
function fxBossStatus(week) {
  const bd = S.boss()['w' + week + '_' + getWY(toDay())];
  if (bd && bd.declared === 'won') return '✅ Vaincu';
  if (bd && bd.declared === 'failed') return '❌ Échoué';
  if (week === getWN(toDay()) && toDay() >= habitWeekStart(GAME_START)) return '⚔️ En cours';
  return '';
}
function fxBossBody(boss, full) {
  const col = FX_DIFF_COL[boss.d] || '#a78bfa';
  const attr = ATTRIBUTES.find(a => a.id === boss.a);
  const pa = (typeof BOSS_PA_BY_DIFF !== 'undefined' && BOSS_PA_BY_DIFF[boss.d]) || 60;
  const steps = (boss.s || []).map(x => '<li>' + fxEsc(x) + '</li>').join('');
  return '<div class="bi-chips"><span class="bi-chip" style="background:' + col + '22;color:' + col + ';border-color:' + col + '44">' + (FX_DIFF_LBL[boss.d] || boss.d) + '</span>' +
    (attr ? '<span class="bi-chip">' + attr.emoji + ' ' + attr.name + '</span>' : '') +
    '<span class="bi-chip bi-rew">+' + boss.r + ' PD · +' + pa + ' PA</span></div>' +
    '<div class="bi-lore">' + fxEsc(boss.l) + '</div>' +
    (steps ? '<div class="bi-sub">Étapes (' + (boss.s || []).length + ')</div><ol class="bi-steps">' + steps + '</ol>' : '');
}

// Info-bulle flottante (souris)
let fxTipEl = null;
function fxTip() {
  if (!fxTipEl) { fxTipEl = document.createElement('div'); fxTipEl.className = 'fx-tip'; fxTipEl.style.display = 'none'; document.body.appendChild(fxTipEl); }
  return fxTipEl;
}
function fxShowTip(boss, ev) {
  const t = fxTip();
  t.innerHTML = '<div class="bi-title">' + fxEsc(boss.i) + ' ' + fxEsc(boss.n) + '</div><div class="bi-week">Semaine ' + boss.week + ' · ' + fxWeekRange(boss.week) + '</div>' + fxBossBody(boss, false) + '<div class="bi-hint">Clique pour le détail</div>';
  t.style.display = 'block';
  fxMoveTip(ev);
}
function fxMoveTip(ev) {
  const t = fxTip(), pad = 14;
  let x = ev.clientX + pad, y = ev.clientY + pad;
  const r = t.getBoundingClientRect();
  if (x + r.width > window.innerWidth - 8) x = Math.max(8, ev.clientX - r.width - pad);
  if (y + r.height > window.innerHeight - 8) y = Math.max(8, window.innerHeight - r.height - 8);
  t.style.left = x + 'px'; t.style.top = y + 'px';
}
function fxHideTip() { if (fxTipEl) fxTipEl.style.display = 'none'; }

// Fiche détaillée (toucher / clic)
function fxOpenBossSheet(boss) {
  fxHideTip();
  const st = fxBossStatus(boss.week);
  const ov = jSheet('bi-overlay',
    '<div class="pu-panel jf">' +
      '<div class="pu-head"><span>' + fxEsc(boss.i) + ' ' + fxEsc(boss.n) + '</span><button type="button" class="pu-x" id="bi-x" aria-label="Fermer">×</button></div>' +
      '<div class="pu-sub">Semaine ' + boss.week + ' · ' + fxWeekRange(boss.week) + (st ? ' · ' + st : '') + '</div>' +
      fxBossBody(boss, true) +
      (boss.week === getWN(toDay()) && toDay() >= habitWeekStart(GAME_START) ? '<div class="pu-btns"><button type="button" class="pu-b ok" id="bi-go">⚔️ Voir sur Aujourd\'hui</button></div>' : '') +
    '</div>');
  ov.querySelector('#bi-x').addEventListener('click', () => jClose('bi-overlay'));
  const go = ov.querySelector('#bi-go');
  if (go) go.addEventListener('click', () => { jClose('bi-overlay'); localStorage.removeItem('ht_boss_wn'); switchTab('today'); renderBoss(toDay()); });
}

// Branche survol + clic sur un élément
function fxAttachBossInfo(el, getBoss) {
  const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  el.classList.add('fx-info');
  if (canHover) {
    el.addEventListener('mouseenter', e => { const b = getBoss(); if (b) fxShowTip(b, e); });
    el.addEventListener('mousemove', e => { if (fxTipEl && fxTipEl.style.display === 'block') fxMoveTip(e); });
    el.addEventListener('mouseleave', fxHideTip);
  }
  el.addEventListener('click', e => {
    if (e.target.closest('button, select, input, label')) return;     // ne gêne pas les boutons existants
    const b = getBoss(); if (b) fxOpenBossSheet(b);
  });
}

// Calendrier des boss (Missions → Boss)
const _fxOrigBossCal = renderBossCalendar;
renderBossCalendar = function () {
  _fxOrigBossCal();
  try {
    const container = document.getElementById('bosscal-content');
    const list = container && container.lastElementChild;
    if (!list) return;
    const sorted = [...getBosses()].sort((a, b) => (a.week || 0) - (b.week || 0));
    Array.prototype.forEach.call(list.children, (row, i) => {
      const boss = sorted[i];
      if (boss) fxAttachBossInfo(row, () => boss);
    });
  } catch (e) {}
};

// Boss de la semaine sur Aujourd'hui : toucher le nom ou l'icône
const _fxOrigRenderBoss = renderBoss;
renderBoss = function (today) {
  _fxOrigRenderBoss(today);
  try {
    const wn = parseInt(localStorage.getItem('ht_boss_wn') || String(getWN(today)), 10);
    const head = document.querySelector('#boss-card .boss-header');
    if (head && fxBossOf(wn)) fxAttachBossInfo(head, () => fxBossOf(wn));
    document.querySelectorAll('#boss-week-sel option').forEach(o => {      // info au survol de la liste (ordinateur)
      const b = fxBossOf(parseInt(o.value, 10)); if (b) o.title = b.l;
    });
  } catch (e) {}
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
    /* info-bulle des boss */
    '.fx-info{cursor:pointer}' +
    '.fx-tip{position:fixed;z-index:1100;max-width:340px;padding:.8rem .9rem;background:var(--surface3,#16233c);border:1px solid var(--border2);border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.55);pointer-events:none;color:var(--text);font-size:.78rem;line-height:1.45}' +
    '.bi-title{font-weight:700;font-size:.9rem}' +
    '.bi-week{font-size:.68rem;color:var(--muted);margin:.1rem 0 .5rem}' +
    '.bi-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:.55rem}' +
    '.bi-chip{font-size:.66rem;font-weight:600;padding:2px 9px;border-radius:999px;border:1px solid var(--border2);color:var(--text2)}' +
    '.bi-rew{color:#fbbf24;font-family:\'DM Mono\',monospace}' +
    '.bi-lore{color:var(--text2);margin-bottom:.5rem}' +
    '.bi-sub{font-size:.68rem;font-weight:700;color:var(--text2);margin:.3rem 0 .2rem}' +
    '.bi-steps{margin:0 0 .2rem 1.1rem;padding:0;color:var(--text2);font-size:.74rem}' +
    '.bi-steps li{margin:1px 0}' +
    '.bi-hint{margin-top:.5rem;font-size:.64rem;color:var(--muted)}' +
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
