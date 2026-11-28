// Shared by the automat scripts: Firebase admin and the Web Push keys.
import {initializeApp, cert} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {createECDH} from 'node:crypto';

export function db() {
  let sa = null;
  try { sa = JSON.parse(process.env.FIREBASE_SA || ''); } catch (e) { sa = null; }
  /* not set up yet: finish quietly (exit 0) – a red run every 30 minutes would only flood the owner with e-mails */
  if (!sa?.project_id) { console.log('⏭️  Brak sekretu FIREBASE_SA (klucz konta usługi Firebase) – pomijam. Instrukcja w CLAUDE.md.'); process.exit(0); }
  initializeApp({credential: cert(sa)});
  return getFirestore();
}
/* keys for Web Push (P-256), made once: the private one stays in srv/vapid (closed by the rules), the public one in pub/vapid for the app */
export async function ensureVapid(F) {
  const sec = F.collection('srv').doc('vapid'), cur = (await sec.get()).data();
  if (cur?.pub && cur?.priv) { await F.collection('pub').doc('vapid').set({key: cur.pub}, {merge: true}); return cur; }
  const e = createECDH('prime256v1'); e.generateKeys();
  let priv = e.getPrivateKey(); if (priv.length < 32) priv = Buffer.concat([Buffer.alloc(32 - priv.length), priv]);
  const k = {pub: e.getPublicKey().toString('base64url'), priv: priv.toString('base64url'), ts: Date.now()};
  await sec.set(k); await F.collection('pub').doc('vapid').set({key: k.pub});
  console.log('✓ utworzono klucze powiadomień');
  return k;
}
