// ══════════════════════════════════════════════
// NAV.JS — 14 onglets regroupés en 5 : barre du bas (téléphone) ou colonne à gauche (grand écran)
// Aucun écran existant n'est modifié : on réutilise les onglets actuels.
// À charger APRÈS journal.js et AVANT app.js.
// ══════════════════════════════════════════════

const NAV_GROUPS = [
  { id: 'today',    icon: '🌅', label: 'Aujourd\'hui', items: [{ tab: 'today' }] },
  { id: 'missions', icon: '👹', label: 'Missions',     items: [{ tab: 'bosscal' }, { tab: 'questlist' }, { tab: 'history' }] },
  { id: 'perso',    icon: '⚔️', label: 'Perso',        items: [{ tab: 'attr' }, { tab: 'skills' }, { tab: 'titles' }, { tab: 'badges' }] },
  { id: 'progress', icon: '📊', label: 'Progrès',      items: [{ tab: 'stats' }, { tab: 'chronicles' }, { tab: 'report' }, { tab: 'contract' }] },
  { id: 'more',     icon: '☰',  label: 'Plus',         items: [{ tab: 'shop' }, { tab: 'guide' }, { action: 'carnet', label: '📓 Carnet' }, { action: 'edit', label: '✏️ Édition' }, { action: 'sync', label: '☁️ Synchro' }, { action: 'backup', label: '💾 Sauvegarde' }] },
];
let navGroupId = 'today';
const navLastTab = {};
let navCurrentTab = 'today';

function navGroupOf(tab) {
  return NAV_GROUPS.find(g => g.items.some(i => i.tab === tab)) || null;
}
function navTabLabel(tab) {
  const b = document.querySelector('.tab-bar .tab-btn[data-tab="' + tab + '"]');
  return b ? b.textContent.trim() : tab;
}

function navBuild() {
  if (document.getElementById('bnav')) return;
  const bar = document.createElement('nav');
  bar.id = 'bnav';
  bar.className = 'bnav';
  bar.setAttribute('aria-label', 'Navigation principale');
  bar.innerHTML = NAV_GROUPS.map(g =>
    '<button type="button" class="bnav-btn" data-group="' + g.id + '"><span class="ic">' + g.icon + '</span><span class="lb">' + g.label + '</span><i class="dot"></i></button>'
  ).join('');
  document.body.appendChild(bar);
  bar.querySelectorAll('.bnav-btn').forEach(b => b.addEventListener('click', () => {
    const g = NAV_GROUPS.find(x => x.id === b.dataset.group);
    const firstTab = g.items.find(i => i.tab);
    const target = navLastTab[g.id] || (firstTab && firstTab.tab);
    if (target) switchTab(target);
  }));

  const sub = document.createElement('div');
  sub.id = 'subnav';
  sub.className = 'subnav';
  const tabBar = document.querySelector('.tab-bar');
  if (tabBar && tabBar.parentNode) tabBar.parentNode.insertBefore(sub, tabBar);
  else document.body.insertBefore(sub, document.body.firstChild);

  document.body.classList.add('has-bnav');
  navRefresh();
}

// Met à jour la barre et la liste des sous-onglets
function navRefresh() {
  const bar = document.getElementById('bnav');
  const sub = document.getElementById('subnav');
  if (!bar || !sub) return;
  const g = NAV_GROUPS.find(x => x.id === navGroupId) || NAV_GROUPS[0];
  bar.querySelectorAll('.bnav-btn').forEach(b => b.classList.toggle('on', b.dataset.group === g.id));

  // pastille de rappel de sauvegarde sur « Plus »
  const moreBtn = bar.querySelector('[data-group="more"]');
  let due = false;
  try { due = backupIsDue(); } catch (e) {}
  if (moreBtn) moreBtn.classList.toggle('alert', due);

  if (g.items.length < 2) { sub.style.display = 'none'; sub.innerHTML = ''; return; }
  sub.style.display = 'flex';
  sub.innerHTML = g.items.map((it, i) => {
    const label = it.tab ? navTabLabel(it.tab) : it.label;
    const on = (it.tab && it.tab === navCurrentTab) || (it.action === 'edit' && typeof editMode !== 'undefined' && editMode);
    return '<button type="button" class="sub-btn' + (on ? ' on' : '') + '" data-i="' + i + '">' + label + '</button>';
  }).join('');
  sub.querySelectorAll('.sub-btn').forEach(b => b.addEventListener('click', () => {
    const it = g.items[parseInt(b.dataset.i, 10)];
    if (it.tab) { switchTab(it.tab); return; }
    if (it.action === 'carnet') openCarnet('skills');
    if (it.action === 'backup') openBackupSheet();
    if (it.action === 'edit') navToggleEdit();
    if (it.action === 'sync') { if (typeof openSyncSheet === 'function') openSyncSheet(); }
  }));
}

function navSync(tab) {
  navCurrentTab = tab;
  const g = navGroupOf(tab);
  if (g) { navGroupId = g.id; navLastTab[g.id] = tab; }
  navRefresh();
}

// ── Mode édition : activé depuis « Plus », avec une pastille flottante pour en sortir ──
function navToggleEdit() {
  if (!editMode && !localStorage.getItem('ht_edit_info')) {
    const ov = jSheet('ed-overlay',
      '<div class="pu-panel jf">' +
        '<div class="pu-head"><span>✏️ Mode édition</span><button type="button" class="pu-x" id="ed-x" aria-label="Fermer">×</button></div>' +
        '<div class="jf-note" style="margin-bottom:.8rem">Le mode édition affiche des boutons pour <b>personnaliser ton jeu</b> :<br>' +
        '• ➕ ajouter tes propres quêtes, skills, boss, bonus et malus<br>' +
        '• ✏️ modifier ou 🗑 supprimer un élément<br>' +
        '• 🔄 régénérer les quêtes de la semaine<br>' +
        '• ✍️ forcer le contrat du lundi<br><br>' +
        'Tu n\'en as pas besoin au quotidien. Une pastille <b>« Quitter l\'édition »</b> reste visible en bas de l\'écran tant qu\'il est actif.</div>' +
        '<div class="pu-btns"><button type="button" class="pu-b ok" id="ed-go">Activer le mode édition</button></div>' +
      '</div>');
    ov.querySelector('#ed-x').addEventListener('click', () => jClose('ed-overlay'));
    ov.querySelector('#ed-go').addEventListener('click', () => { localStorage.setItem('ht_edit_info', '1'); jClose('ed-overlay'); toggleEditMode(); });
    return;
  }
  toggleEditMode();
}
function navEditPill() {
  let pill = document.getElementById('edit-pill');
  if (!pill) {
    pill = document.createElement('button');
    pill.id = 'edit-pill';
    pill.type = 'button';
    pill.className = 'edit-pill';
    pill.textContent = '✏️ Quitter l\'édition';
    pill.addEventListener('click', () => toggleEditMode());
    document.body.appendChild(pill);
  }
  pill.style.display = (typeof editMode !== 'undefined' && editMode) ? 'block' : 'none';
}
const _navOrigToggleEdit = toggleEditMode;
toggleEditMode = function () {
  _navOrigToggleEdit();
  navEditPill();
  navRefresh();
};

// On enveloppe switchTab (ui.js) : tout appel existant met aussi à jour la navigation
const _navOrigSwitchTab = switchTab;
switchTab = function (name) {
  _navOrigSwitchTab(name);
  navSync(name);
};

if (typeof document !== 'undefined') {
  const st = document.createElement('style');
  st.textContent =
    '.tab-bar{display:none !important}' +
    '.edit-bar{display:none !important}' +
    '.edit-pill{display:none;position:fixed;right:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:880;min-height:44px;padding:.55rem 1rem;font:inherit;font-size:.78rem;font-weight:600;color:#fff;background:#f97316;border:0;border-radius:999px;box-shadow:0 4px 18px rgba(249,115,22,.45);cursor:pointer}' +
    '.has-bnav{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px))}' +
    '.bnav{position:fixed;left:0;right:0;bottom:0;z-index:900;display:flex;background:var(--surface);border-top:1px solid var(--border2);padding-bottom:env(safe-area-inset-bottom,0px);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}' +
    '.bnav-btn{position:relative;flex:1;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 2px;background:none;border:0;color:var(--muted);font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.bnav-btn .ic{font-size:1.3rem;line-height:1}' +
    '.bnav-btn .lb{font-size:.62rem;font-weight:600;letter-spacing:.01em}' +
    '.bnav-btn.on{color:var(--accent)}' +
    '.bnav-btn.on .ic{filter:drop-shadow(0 0 8px var(--accent))}' +
    '.bnav-btn .dot{display:none;position:absolute;top:8px;left:calc(50% + 10px);width:8px;height:8px;border-radius:50%;background:#f59e0b}' +
    '.bnav-btn.alert .dot{display:block}' +
    '.subnav{display:none;gap:6px;overflow-x:auto;padding:.5rem 1rem;position:sticky;top:0;z-index:60;background:var(--bg);border-bottom:1px solid var(--border);-webkit-overflow-scrolling:touch;scrollbar-width:none}' +
    '.subnav::-webkit-scrollbar{display:none}' +
    '.sub-btn{flex:0 0 auto;min-height:40px;padding:.45rem .85rem;font:inherit;font-size:.78rem;font-weight:500;color:var(--text2);background:var(--surface2);border:1px solid var(--border);border-radius:999px;cursor:pointer;white-space:nowrap}' +
    '.sub-btn.on{color:var(--accent);border-color:var(--accent);background:rgba(58,168,255,.1)}' +
    '@media (min-width:1100px){' +
      '.has-bnav{padding-bottom:0;padding-left:96px}' +
      '.edit-pill{bottom:18px}' +
      '.bnav{top:0;right:auto;bottom:0;width:96px;flex-direction:column;justify-content:flex-start;gap:6px;padding:18px 0;border-top:0;border-right:1px solid var(--border2)}' +
      '.bnav-btn{flex:0 0 auto;min-height:70px}' +
    '}';
  document.head.appendChild(st);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', navBuild);
  else navBuild();
}
