// api/sync.js — Synchronisation du jeu entre appareils (stockage Upstash Redis)
// Variables d'environnement à définir dans Vercel :
//   SYNC_CODE                        → ton code d'accès personnel (long : 12 caractères ou plus)
//   KV_REST_API_URL / KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN)
//                                    → ajoutées automatiquement quand tu relies la base Upstash au projet
import { timingSafeEqual } from 'node:crypto';

const KEY = 'solo-leveling:state';
const MAX_BYTES = 950000;

function sameCode(a, b) {
  const A = Buffer.from(String(a || '')), B = Buffer.from(String(b || ''));
  return A.length === B.length && timingSafeEqual(A, B);
}

// Limite les essais de code : au-delà de 8 échecs en 10 minutes, on refuse tout (par instance du serveur)
const FAILS = { n: 0, since: 0 };
function tooManyFails() {
  const now = Date.now();
  if (now - FAILS.since > 600000) { FAILS.n = 0; FAILS.since = now; }
  return FAILS.n >= 8;
}

export default async function handler(req, res) {
  // Pas d'en-têtes CORS : l'app appelle ce serveur depuis son propre site, les autres sites sont refusés par le navigateur.
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée.' });

  const code  = process.env.SYNC_CODE;
  const url   = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!code || !url || !token) return res.status(503).json({ error: 'Synchronisation non configurée sur le serveur.' });

  const { action, pass, baseTs, payload } = req.body || {};
  if (tooManyFails()) return res.status(429).json({ error: 'Trop d\'essais. Réessaie dans quelques minutes.' });
  if (!sameCode(pass, code)) {
    FAILS.n++;
    await new Promise(r => setTimeout(r, 600));          // ralentit les essais au hasard
    return res.status(401).json({ error: 'Code incorrect.' });
  }
  FAILS.n = 0;

  async function redis(cmd) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmd),
    });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || 'Erreur de la base');
    return j.result;
  }

  try {
    if (action === 'get') {
      const v = await redis(['GET', KEY]);
      return res.status(200).json({ state: v ? JSON.parse(v) : null });
    }
    if (action === 'set') {
      if (!payload || typeof payload.ts !== 'number' || !payload.data || typeof payload.data !== 'object') {
        return res.status(400).json({ error: 'Données invalides.' });
      }
      if (JSON.stringify(payload).length > MAX_BYTES) return res.status(413).json({ error: 'Données trop volumineuses.' });
      const current = await redis(['GET', KEY]);
      let curTs = 0;
      if (current) {
        const cur = JSON.parse(current);
        curTs = typeof cur.ts === 'number' ? cur.ts : 0;
        if (curTs > (Number(baseTs) || 0)) {
          return res.status(409).json({ error: 'Une version plus récente existe.', state: cur });
        }
      }
      // Numéro de version attribué par le serveur : toujours croissant, même si l'heure d'un appareil est décalée
      const ts = Math.max(Date.now(), curTs + 1);
      await redis(['SET', KEY, JSON.stringify({ ts: ts, data: payload.data })]);
      return res.status(200).json({ ok: true, ts: ts });
    }
    return res.status(400).json({ error: 'Action inconnue.' });
  } catch (e) {
    return res.status(500).json({ error: 'Erreur de stockage.' });
  }
}
