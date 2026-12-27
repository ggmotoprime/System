// ══════════════════════════════════════════════
// JOURNAL.JS — Fiches Skill, parties d'échecs, carnet, sauvegarde / restauration
// À charger APRÈS habits.js.
// ══════════════════════════════════════════════

const SKILLLOG_KEY = 'ht_skilllog';   // [{id, date, title, cat, note}]
const CHESSLOG_KEY = 'ht_chesslog';   // [{id, date, result, opening, lesson}]
const BACKUP_KEY   = 'ht_last_backup';

// ── Outils ──
function jLoad(key) {
  try { const a = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function jSave(key, arr) { localStorage.setItem(key, JSON.stringify(arr)); }
function jEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function jId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function jDayLabel(date) {
  if (date === toDay()) return 'aujourd\'hui';
  return new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}
function jShortDate(date) {
  return new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
function jSheet(id, html) {
  let ov = document.getElementById(id);
  if (!ov) {
    ov = document.createElement('div');
    ov.id = id;
    ov.className = 'pu-overlay';
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) jClose(id); });
  }
  ov.innerHTML = html;
  ov.style.display = 'flex';
  return ov;
}
function jClose(id) {
  const ov = document.getElementById(id);
  if (ov) ov.style.display = 'none';
}
function jAfterChange() {
  rebuildAllData();
  renderToday();
  try { checkAwakening(); } catch (e) {}
}

// ── Lecture des logs (avec petit cache pour ne pas relire 365 fois) ──
let _jc = { sk: null, skSet: null, ch: null, chSet: null };
function _skillDays() {
  const raw = localStorage.getItem(SKILLLOG_KEY);
  if (raw !== _jc.sk || !_jc.skSet) {
    _jc.sk = raw; _jc.skSet = {};
    jLoad(SKILLLOG_KEY).forEach(f => { _jc.skSet[f.date] = (_jc.skSet[f.date] || 0) + 1; });
  }
  return _jc.skSet;
}
function _chessDays() {
  const raw = localStorage.getItem(CHESSLOG_KEY);
  if (raw !== _jc.ch || !_jc.chSet) {
    _jc.ch = raw; _jc.chSet = {};
    jLoad(CHESSLOG_KEY).forEach(p => { if (p.lesson && String(p.lesson).trim()) _jc.chSet[p.date] = (_jc.chSet[p.date] || 0) + 1; });
  }
  return _jc.chSet;
}
// Appelé par habits.js : Skill et Chess se valident grâce au carnet
function journalDerived(dateStr, dayObj) {
  dayObj['Skill'] = !!_skillDays()[dateStr];
  dayObj['Chess'] = !!_chessDays()[dateStr];
}
function fichesOf(date) { return jLoad(SKILLLOG_KEY).filter(f => f.date === date); }
function partiesOf(date) { return jLoad(CHESSLOG_KEY).filter(p => p.date === date); }

// Petit texte ajouté sur le chip
function habitChipExtra(h, date) {
  const style = ' <small style="opacity:.75;font-weight:500">';
  if (h === 'Skill') {
    const n = fichesOf(date).length;
    return n ? style + n + ' fiche' + (n > 1 ? 's' : '') + '</small>' : '';
  }
  if (h === 'Chess') {
    const p = partiesOf(date);
    if (!p.length) return '';
    const ok = p.some(x => x.lesson && String(x.lesson).trim());
    return style + p.length + ' partie' + (p.length > 1 ? 's' : '') + (ok ? '' : ' · à analyser') + '</small>';
  }
  return '';
}
// Appelé quand on tape sur Skill ou Chess
function habitSpecialClick(h, date) {
  if (h === 'Skill') { openSkillSheet(date); return true; }
  if (h === 'Chess') { openChessSheet(date); return true; }
  return false;
}

// ══════════ SKILL : nouvelle fiche ══════════
function skillCatNames() {
  let names = [];
  try { names = getSkillCats().map(c => c.cat); } catch (e) {}
  return names.concat(['Autre']);
}
function openSkillSheet(date) {
  const list = fichesOf(date);
  const opts = skillCatNames().map(c => '<option value="' + jEsc(c) + '">' + jEsc(c) + '</option>').join('');
  const items = list.map(f =>
    '<div class="jf-item"><b>' + jEsc(f.title) + '</b><span class="jf-cat">' + jEsc(f.cat) + '</span>' +
    (f.note ? '<div class="jf-note">' + jEsc(f.note) + '</div>' : '') + '</div>').join('');
  const ov = jSheet('sk-overlay',
    '<div class="pu-panel jf">' +
      '<div class="pu-head"><span>Skill · ' + jDayLabel(date) + '</span><button type="button" class="pu-x" id="sk-x" aria-label="Fermer">×</button></div>' +
      (list.length ? '<div class="pu-sub">' + list.length + ' fiche' + (list.length > 1 ? 's' : '') + ' enregistrée' + (list.length > 1 ? 's' : '') + ' ce jour : la journée est validée.</div><div class="jf-list">' + items + '</div>'
                   : '<div class="pu-sub">Apprends une chose nouvelle, puis note-la : c\'est ce qui valide Skill.</div>') +
      '<input class="jf-input" id="sk-title" placeholder="Ce que j\'ai appris (titre)" maxlength="120" autocomplete="off">' +
      '<select class="jf-input" id="sk-cat">' + opts + '</select>' +
      '<textarea class="jf-input" id="sk-note" rows="3" placeholder="Ce que je retiens, en 2-3 lignes" maxlength="800"></textarea>' +
      '<div class="pu-warn" id="sk-err"></div>' +
      '<div class="pu-btns"><button type="button" class="pu-b ok" id="sk-save">✅ Enregistrer la fiche</button></div>' +
      '<div class="pu-btns"><button type="button" class="pu-b sec" id="sk-book">📓 Voir le carnet</button></div>' +
    '</div>');
  ov.querySelector('#sk-x').addEventListener('click', () => jClose('sk-overlay'));
  ov.querySelector('#sk-book').addEventListener('click', () => { jClose('sk-overlay'); openCarnet('skills'); });
  ov.querySelector('#sk-save').addEventListener('click', () => {
    const title = ov.querySelector('#sk-title').value.trim();
    if (!title) { ov.querySelector('#sk-err').textContent = 'Écris au moins le titre de ce que tu as appris.'; return; }
    const arr = jLoad(SKILLLOG_KEY);
    arr.push({ id: jId(), date: date, title: title, cat: ov.querySelector('#sk-cat').value, note: ov.querySelector('#sk-note').value.trim() });
    jSave(SKILLLOG_KEY, arr);
    jClose('sk-overlay');
    jAfterChange();
  });
}

// ══════════ CHESS : une partie + son analyse ══════════
function openChessSheet(date) {
  const list = partiesOf(date);
  const RES = { W: '✅ Victoire', D: '🤝 Nulle', L: '❌ Défaite' };
  const items = list.map(p =>
    '<div class="jf-item"><b>' + (RES[p.result] || '') + '</b>' + (p.opening ? '<span class="jf-cat">' + jEsc(p.opening) + '</span>' : '') +
    (p.lesson ? '<div class="jf-note">' + jEsc(p.lesson) + '</div>' : '<div class="jf-note">À analyser</div>') + '</div>').join('');
  let result = null;
  const ov = jSheet('ch-overlay',
    '<div class="pu-panel jf">' +
      '<div class="pu-head"><span>Chess · ' + jDayLabel(date) + '</span><button type="button" class="pu-x" id="ch-x" aria-label="Fermer">×</button></div>' +
      (list.length ? '<div class="pu-sub">Parties de ce jour :</div><div class="jf-list">' + items + '</div>'
                   : '<div class="pu-sub">Une partie jouée et analysée en profondeur valide Chess.</div>') +
      '<div class="pu-btns" id="ch-res">' +
        '<button type="button" class="pu-b" data-r="W">✅ Victoire</button>' +
        '<button type="button" class="pu-b" data-r="D">🤝 Nulle</button>' +
        '<button type="button" class="pu-b" data-r="L">❌ Défaite</button>' +
      '</div>' +
      '<input class="jf-input" id="ch-op" placeholder="Ouverture jouée (facultatif)" maxlength="80" autocomplete="off">' +
      '<textarea class="jf-input" id="ch-lesson" rows="3" placeholder="Leçon de mon analyse : erreur clé, idée à retenir" maxlength="800"></textarea>' +
      '<div class="pu-warn" id="ch-err"></div>' +
      '<div class="pu-btns"><button type="button" class="pu-b ok" id="ch-save">✅ Enregistrer la partie</button></div>' +
      '<div class="pu-btns"><button type="button" class="pu-b sec" id="ch-book">📓 Voir l\'historique</button></div>' +
    '</div>');
  ov.querySelector('#ch-x').addEventListener('click', () => jClose('ch-overlay'));
  ov.querySelector('#ch-book').addEventListener('click', () => { jClose('ch-overlay'); openCarnet('chess'); });
  ov.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => {
    result = b.dataset.r;
    ov.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x === b));
  }));
  ov.querySelector('#ch-save').addEventListener('click', () => {
    const lesson = ov.querySelector('#ch-lesson').value.trim();
    if (!result) { ov.querySelector('#ch-err').textContent = 'Choisis le résultat de la partie.'; return; }
    if (!lesson) { ov.querySelector('#ch-err').textContent = 'Écris la leçon de ton analyse : c\'est ce qui valide Chess.'; return; }
    const arr = jLoad(CHESSLOG_KEY);
    arr.push({ id: jId(), date: date, result: result, opening: ov.querySelector('#ch-op').value.trim(), lesson: lesson });
    jSave(CHESSLOG_KEY, arr);
    jClose('ch-overlay');
    jAfterChange();
  });
}

// ══════════ CARNET : toutes les fiches et toutes les parties ══════════
function openCarnet(tab, catFilter) {
  tab = tab || 'skills';
  const skills = jLoad(SKILLLOG_KEY).slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  const games = jLoad(CHESSLOG_KEY).slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  let body = '';
  if (tab === 'skills') {
    const cats = [...new Set(skills.map(f => f.cat))];
    const shown = catFilter ? skills.filter(f => f.cat === catFilter) : skills;
    const days = new Set(skills.map(f => f.date)).size;
    body += '<div class="pu-sub">' + skills.length + ' fiche' + (skills.length > 1 ? 's' : '') + ' · ' + days + ' jour' + (days > 1 ? 's' : '') + ' d\'apprentissage</div>';
    if (cats.length > 1) {
      body += '<select class="jf-input" id="cn-cat"><option value="">Toutes les catégories (' + skills.length + ')</option>' +
        cats.map(c => '<option value="' + jEsc(c) + '"' + (c === catFilter ? ' selected' : '') + '>' + jEsc(c) + ' (' + skills.filter(f => f.cat === c).length + ')</option>').join('') + '</select>';
    }
    body += '<div class="jf-list big">' + (shown.length ? shown.map(f =>
      '<div class="jf-item"><div class="jf-row"><b>' + jEsc(f.title) + '</b><button type="button" class="jf-del" data-del="sk" data-id="' + f.id + '" aria-label="Supprimer">×</button></div>' +
      '<span class="jf-cat">' + jEsc(f.cat) + '</span><span class="jf-date">' + jShortDate(f.date) + '</span>' +
      (f.note ? '<div class="jf-note">' + jEsc(f.note) + '</div>' : '') + '</div>').join('') : '<div class="jf-empty">Aucune fiche pour le moment.</div>') + '</div>';
  } else {
    const w = games.filter(g => g.result === 'W').length, d = games.filter(g => g.result === 'D').length, l = games.filter(g => g.result === 'L').length;
    body += '<div class="pu-sub">' + games.length + ' partie' + (games.length > 1 ? 's' : '') + ' · ' + w + ' V · ' + d + ' N · ' + l + ' D</div>';
    const RES = { W: '✅', D: '🤝', L: '❌' };
    body += '<div class="jf-list big">' + (games.length ? games.map(g =>
      '<div class="jf-item"><div class="jf-row"><b>' + (RES[g.result] || '') + ' ' + (g.opening ? jEsc(g.opening) : 'Partie') + '</b><button type="button" class="jf-del" data-del="ch" data-id="' + g.id + '" aria-label="Supprimer">×</button></div>' +
      '<span class="jf-date">' + jShortDate(g.date) + '</span><div class="jf-note">' + jEsc(g.lesson || 'À analyser') + '</div></div>').join('') : '<div class="jf-empty">Aucune partie pour le moment.</div>') + '</div>';
  }
  const ov = jSheet('cn-overlay',
    '<div class="pu-panel jf tall">' +
      '<div class="pu-head"><span>📓 Carnet</span><button type="button" class="pu-x" id="cn-x" aria-label="Fermer">×</button></div>' +
      '<div class="pu-btns"><button type="button" class="pu-b' + (tab === 'skills' ? ' on' : '') + '" data-tab="skills">Skills</button><button type="button" class="pu-b' + (tab === 'chess' ? ' on' : '') + '" data-tab="chess">Échecs</button></div>' +
      body +
    '</div>');
  ov.querySelector('#cn-x').addEventListener('click', () => jClose('cn-overlay'));
  ov.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => openCarnet(b.dataset.tab)));
  const sel = ov.querySelector('#cn-cat');
  if (sel) sel.addEventListener('change', () => openCarnet('skills', sel.value));
  ov.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Supprimer cette entrée ?')) return;
    const key = b.dataset.del === 'sk' ? SKILLLOG_KEY : CHESSLOG_KEY;
    jSave(key, jLoad(key).filter(x => x.id !== b.dataset.id));
    jAfterChange();
    openCarnet(tab, catFilter);
  }));
}

// ══════════ SAUVEGARDE / RESTAURATION ══════════
function backupDaysSince() {
  const last = localStorage.getItem(BACKUP_KEY);
  if (!last) return null;
  return Math.round((new Date(toDay() + 'T12:00:00') - new Date(last + 'T12:00:00')) / 86400000);
}
function backupIsDue() {
  if (toDay() < GAME_START) return false;
  const d = backupDaysSince();
  if (d === null) return Math.round((new Date(toDay() + 'T12:00:00') - new Date(GAME_START + 'T12:00:00')) / 86400000) >= 3;
  return d >= 7;
}
function buildBackupPayload() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k !== 'ht_pre_import') data[k] = localStorage.getItem(k);
  }
  return JSON.stringify({ app: 'solo-leveling', version: 1, exportedAt: new Date().toISOString(), data: data });
}
async function exportBackup() {
  const name = 'solo-leveling-' + toDay() + '.json';
  const payload = buildBackupPayload();
  let shared = false;
  try {
    const file = new File([payload], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      shared = true;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;   // l'utilisateur a annulé
  }
  if (!shared) {
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  localStorage.setItem(BACKUP_KEY, toDay());
  openBackupSheet();
  try { navRefresh(); } catch (e) {}
}
function importBackupFile(file) {
  const r = new FileReader();
  r.onload = () => {
    let obj;
    try { obj = JSON.parse(r.result); } catch (e) { obj = null; }
    if (!obj || obj.app !== 'solo-leveling' || !obj.data || typeof obj.data !== 'object') { alert('Ce fichier n\'est pas une sauvegarde valide.'); return; }
    const n = Object.keys(obj.data).length;
    if (!confirm('Remplacer toutes les données de cet appareil par cette sauvegarde (' + n + ' éléments, du ' + String(obj.exportedAt || '').slice(0, 10) + ') ?')) return;
    try { localStorage.setItem('ht_pre_import', buildBackupPayload()); } catch (e) {}   // filet de sécurité
    const keep = localStorage.getItem('ht_pre_import');
    localStorage.clear();
    if (keep) localStorage.setItem('ht_pre_import', keep);
    Object.keys(obj.data).forEach(k => { if (k !== 'ht_pre_import') localStorage.setItem(k, obj.data[k]); });
    ['ht_reset_2027', 'ht_bosses_v2', 'ht_skills_v2', 'ht_quests_v2'].forEach(k => localStorage.setItem(k, '1'));   // pas de nouvelle remise à zéro
    location.reload();
  };
  r.readAsText(file);
}
function openBackupSheet() {
  const d = backupDaysSince();
  const last = d === null ? 'Aucune sauvegarde pour le moment.' : (d === 0 ? 'Dernière sauvegarde : aujourd\'hui.' : 'Dernière sauvegarde : il y a ' + d + ' jour' + (d > 1 ? 's' : '') + '.');
  const ov = jSheet('bk-overlay',
    '<div class="pu-panel jf">' +
      '<div class="pu-head"><span>💾 Sauvegarde</span><button type="button" class="pu-x" id="bk-x" aria-label="Fermer">×</button></div>' +
      '<div class="pu-sub">' + last + '</div>' +
      '<div class="jf-note" style="margin-bottom:.8rem">Tes données sont enregistrées sur cet appareil. Un fichier de sauvegarde te protège si le navigateur les efface, et te permet de les passer sur un autre appareil. Range-le dans Fichiers ou iCloud.</div>' +
      '<div class="pu-btns"><button type="button" class="pu-b ok" id="bk-export">💾 Sauvegarder dans un fichier</button></div>' +
      '<div class="pu-btns"><button type="button" class="pu-b" id="bk-import">📂 Restaurer depuis un fichier</button></div>' +
      '<input type="file" id="bk-file" accept=".json,application/json" style="display:none">' +
    '</div>');
  ov.querySelector('#bk-x').addEventListener('click', () => jClose('bk-overlay'));
  ov.querySelector('#bk-export').addEventListener('click', exportBackup);
  const fi = ov.querySelector('#bk-file');
  ov.querySelector('#bk-import').addEventListener('click', () => fi.click());
  fi.addEventListener('change', () => { if (fi.files && fi.files[0]) importBackupFile(fi.files[0]); });
}

// ── Styles des fenêtres de saisie ──
if (typeof document !== 'undefined') {
  const st = document.createElement('style');
  st.textContent =
    '.pu-panel.jf{max-height:88vh;overflow-y:auto}' +
    '.pu-panel.jf.tall{height:88vh}' +
    '.jf-input{display:block;width:100%;box-sizing:border-box;margin:0 0 8px;padding:.7rem .8rem;font:inherit;font-size:16px;color:var(--text);background:var(--surface2);border:1px solid var(--border2);border-radius:10px}' +
    'textarea.jf-input{resize:vertical;min-height:84px}' +
    '.jf-list{margin-bottom:.7rem}.jf-list.big{max-height:none}' +
    '.jf-item{padding:.55rem .65rem;margin-bottom:6px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;font-size:.82rem}' +
    '.jf-row{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}' +
    '.jf-cat{display:inline-block;margin-right:8px;font-size:.68rem;color:var(--accent)}' +
    '.jf-date{font-size:.68rem;color:var(--muted)}' +
    '.jf-note{margin-top:.25rem;font-size:.78rem;color:var(--text2);white-space:pre-wrap;word-break:break-word}' +
    '.jf-empty{padding:1rem;text-align:center;color:var(--muted);font-size:.8rem}' +
    '.jf-del{background:none;border:none;color:var(--muted);font-size:1.3rem;line-height:1;cursor:pointer;min-width:36px;min-height:36px}' +
    '.pu-warn:empty{display:none}';
  document.head.appendChild(st);
}
