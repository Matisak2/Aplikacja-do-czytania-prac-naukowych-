// 🔔 Notifications on this phone (Web Push). The automat (scripts/notify.mjs, GitHub Actions) sends them; this file only
// asks for permission and keeps the phone's address in Firestore users/<uid>/push/<device>. Needs login (cloud.js).
// On iPhone it works only for the app added to the home screen (iOS 16.4+).
import {doc, getDoc, setDoc, deleteDoc} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {db, currentUser} from './cloud.js';

const LS = 'dw_push';
const b64u = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, c => c.charCodeAt(0)); };
const lsGet = () => { try { return localStorage.getItem(LS); } catch (e) { return null; } };
const lsSet = v => { try { if (v) localStorage.setItem(LS, v); else localStorage.removeItem(LS); } catch (e) { /* ignore */ } };

export const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const standaloneNeeded = () => /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;

/* 'unsupported' | 'denied' | 'on' | 'off' */
export async function status() {
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    return sub && Notification.permission === 'granted' && lsGet() ? 'on' : 'off';
  } catch (e) { return 'off'; }
}

export async function enable() {
  const u = currentUser();
  if (!u) throw new Error('login');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('denied');
  const key = (await getDoc(doc(db, 'pub', 'vapid'))).data()?.key;
  if (!key) throw new Error('novapid');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(key)});
  const id = lsGet() || Math.random().toString(36).slice(2, 10);
  await setDoc(doc(db, 'users', u.uid, 'push', id), {sub: JSON.parse(JSON.stringify(sub)), ua: navigator.userAgent.slice(0, 120), ts: Date.now()});
  lsSet(id);
}

export async function disable() {
  const id = lsGet(), u = currentUser();
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); }
  catch (e) { /* already gone */ }
  if (id && u) await deleteDoc(doc(db, 'users', u.uid, 'push', id)).catch(() => {});
  lsSet(null);
}

export const errText = e => ({
  login: 'Najpierw zaloguj się (karta Konto wyżej).',
  denied: 'Telefon nie pozwolił na powiadomienia. Włącz je w ustawieniach telefonu dla tej aplikacji.',
  novapid: 'Powiadomienia ruszą po pierwszym uruchomieniu automatu na GitHubie (klucz FIREBASE_SA) – spróbuj po nim.',
}[e?.message] || 'Nie udało się włączyć powiadomień (' + (e?.message || e) + ').');
