// ══════════════════════════════════════════════
// SYNC.JS — Synchronisation entre appareils (iPhone, PC, iPad)
// Sans code d'accès enregistré, ce fichier ne fait rien : l'app reste 100 % locale.
// À charger APRÈS fx.js et AVANT app.js.
// ══════════════════════════════════════════════

const SYNC_PASS_KEY = 'ht_sync_pass';
const SYNC_TS_KEY = 'ht_sync_ts';
const SYNC_DIRTY_KEY = 'ht_sync_dirty';
const SYNC_EXCLUDE = ['ht_sync_pass', 'ht_sync_ts', 'ht_sync_dirty', 'ht_theme', 'ht_archive_2026', 'ht_pre_import',
  'ht_conflict_backup', 'ht_csk_backup', 'ht_cq_backup', 'ht_last_backup', 'ht_edit_info'];

let syncApplying = false;   // vrai pendant qu'on écrit les données reçues (pas de renvoi)
let syncReady = false;      // faux tant que la première lecture n'est pas terminée
let syncTimer = null;
let syncBusy = false;
let syncInfo = { kind: 'off', text: '' };

function syncPass() { return localStorage.getItem(SYNC_PASS_KEY) || ''; }
function syncIsKey(k) { return !!k && SYNC_EXCLUDE.indexOf(k) === -1; }
function syncLocalTs() { return parseInt(localStorage.getItem(SYNC_TS_KEY) || '0', 10) || 0; }
function syncSetQuiet(k, v) {
  syncApplying = true;
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } finally { syncApplying = false; }
}
function syncCollect() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (syncIsKey(k)) data[k] = localStorage.getItem(k);
  }
  return data;
}

// ── Détection des changements ──
function syncMarkDirty(k) {
  if (syncApplying || !syncIsKey(k) || !syncPass()) return;
  syncSetQuiet(SYNC_DIRTY_KEY, '1');
  if (!syncReady) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncPush, 2500);
}
(function patchStorage() {
  if (typeof Storage === 'undefined') return;
  const _set = Storage.prototype.setItem, _rm = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) { _set.call(this, k, v); if (this === window.localStorage) syncMarkDirty(k); };
  Storage.prototype.removeItem = function (k) { _rm.call(this, k); if (this === window.localStorage) syncMarkDirty(k); };
})();

// ── Appel au serveur ──
async function syncCall(body) {
  const r = await fetch('/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let j = {};
  try { j = await r.json(); } catch (e) {}
  return { status: r.status, body: j };
}
function syncSetInfo(kind, text) {
  syncInfo = { kind: kind, text: text };
  const el = document.getElementById('sy-status');
  if (el) { el.textContent = text; el.className = 'pu-sub sy-' + kind; }
}
function syncErrorFor(res) {
  if (res.status === 401) return 'Code incorrect.';
  if (res.status === 503 || res.status === 404) return 'Le serveur n\'est pas encore configuré (voir les étapes de mise en place).';
  return (res.body && res.body.error) || 'Erreur de synchronisation.';
}

// ── Appliquer l'état reçu du serveur ──
function syncApply(state, reloadAfter) {
  try { localStorage.setItem('ht_conflict_backup', JSON.stringify(syncCollect())); } catch (e) {}
  syncApplying = true;
  try {
    const remote = state.data || {};
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (syncIsKey(k) && !(k in remote)) toRemove.push(k); }
    toRemove.forEach(k => localStorage.removeItem(k));
    Object.keys(remote).forEach(k => { if (syncIsKey(k)) localStorage.setItem(k, remote[k]); });
    localStorage.setItem(SYNC_TS_KEY, String(state.ts));
    localStorage.removeItem(SYNC_DIRTY_KEY);
  } finally { syncApplying = false; }
  if (reloadAfter !== false) location.reload();
}

// ── Envoyer ──
async function syncPush() {
  const pass = syncPass();
  if (!pass || syncBusy) return 'skip';
  syncBusy = true;
  clearTimeout(syncTimer);
  try {
    const payload = { ts: Date.now(), data: syncCollect() };
    if (JSON.stringify(payload).length > 940000) { syncSetInfo('err', 'Données trop volumineuses pour la synchronisation.'); return 'err'; }
    syncSetInfo('busy', 'Envoi en cours…');
    const res = await syncCall({ action: 'set', pass: pass, baseTs: syncLocalTs(), payload: payload });
    if (res.status === 200) {
      syncSetQuiet(SYNC_TS_KEY, String(res.body.ts || payload.ts));
      syncSetQuiet(SYNC_DIRTY_KEY, null);
      syncSetInfo('ok', 'Synchronisé à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '.');
      return 'ok';
    }
    if (res.status === 409 && res.body.state) {
      syncSetInfo('warn', 'Une version plus récente (autre appareil) a été chargée.');
      syncApply(res.body.state);
      return 'conflict';
    }
    syncSetInfo('err', syncErrorFor(res));
    return 'err';
  } catch (e) {
    syncSetInfo('err', 'Pas de connexion : la synchronisation reprendra plus tard.');
    return 'offline';
  } finally { syncBusy = false; }
}

// ── Recevoir ──
async function syncPull() {
  const pass = syncPass();
  if (!pass || syncBusy) return 'skip';
  if (localStorage.getItem(SYNC_DIRTY_KEY) === '1') return syncPush();   // d'abord envoyer ce qui n'est pas parti
  syncBusy = true;
  try {
    syncSetInfo('busy', 'Vérification…');
    const res = await syncCall({ action: 'get', pass: pass });
    if (res.status !== 200) { syncSetInfo('err', syncErrorFor(res)); return 'err'; }
    const st = res.body.state;
    if (!st) { syncBusy = false; return await syncPush(); }          // rien en ligne : on envoie ce appareil
    if (st.ts > syncLocalTs()) { syncApply(st); return 'applied'; }
    syncSetInfo('ok', 'À jour.');
    return 'uptodate';
  } catch (e) {
    syncSetInfo('err', 'Pas de connexion : la synchronisation reprendra plus tard.');
    return 'offline';
  } finally { syncBusy = false; }
}

// ── Fenêtre « Synchronisation » ──
function openSyncSheet() {
  const has = !!syncPass();
  const ov = jSheet('sy-overlay',
    '<div class="pu-panel jf">' +
      '<div class="pu-head"><span>☁️ Synchronisation</span><button type="button" class="pu-x" id="sy-x" aria-label="Fermer">×</button></div>' +
      '<div class="jf-note" style="margin-bottom:.7rem">Relie tes appareils (iPhone, PC, iPad) pour retrouver le même jeu partout. Entre le même code sur chacun.</div>' +
      '<div id="sy-status" class="pu-sub sy-' + syncInfo.kind + '">' + (has ? (syncInfo.text || 'Connecté.') : 'Non connecté : l\'app reste sur cet appareil.') + '</div>' +
      (has
        ? '<div class="pu-btns"><button type="button" class="pu-b ok" id="sy-now">🔄 Synchroniser maintenant</button></div>' +
          '<div class="pu-btns"><button type="button" class="pu-b sec" id="sy-off">Se déconnecter</button></div>'
        : '<input class="jf-input" id="sy-pass" type="password" placeholder="Ton code d\'accès" autocomplete="off">' +
          '<div class="pu-btns"><button type="button" class="pu-b ok" id="sy-on">Se connecter</button></div>') +
    '</div>');
  ov.querySelector('#sy-x').addEventListener('click', () => jClose('sy-overlay'));
  const now = ov.querySelector('#sy-now');
  if (now) now.addEventListener('click', async () => { await syncPush(); if (syncInfo.kind === 'ok') await syncPull(); });
  const off = ov.querySelector('#sy-off');
  if (off) off.addEventListener('click', () => { syncSetQuiet(SYNC_PASS_KEY, null); syncSetQuiet(SYNC_TS_KEY, null); syncSetQuiet(SYNC_DIRTY_KEY, null); syncInfo = { kind: 'off', text: '' }; openSyncSheet(); });
  const on = ov.querySelector('#sy-on');
  if (on) on.addEventListener('click', async () => {
    const v = ov.querySelector('#sy-pass').value.trim();
    if (!v) { syncSetInfo('err', 'Entre ton code d\'accès.'); return; }
    syncSetQuiet(SYNC_PASS_KEY, v);
    const r = await syncPull();
    if (r === 'err') { syncSetQuiet(SYNC_PASS_KEY, null); return; }
    syncReady = true;
    openSyncSheet();
  });
}

// ── Démarrage : si un code est enregistré, on se met à jour puis on surveille ──
(function syncStart() {
  if (typeof document === 'undefined') return;
  const st = document.createElement('style');
  st.textContent = '.sy-ok{color:#22c55e}.sy-err{color:#f87171}.sy-warn{color:#f59e0b}.sy-busy{color:var(--text2)}';
  document.head.appendChild(st);

  const go = async () => {
    if (syncPass()) { await syncPull(); }
    syncReady = true;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();

  document.addEventListener('visibilitychange', () => { if (!document.hidden && syncReady && syncPass()) syncPull(); });
  window.addEventListener('online', () => { if (syncReady && syncPass()) syncPull(); });
})();
