/* ============================================================
   AFCO BOTSWANA — FIREBASE DATA LAYER
   ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCsRVjm8GYT78x0BPFVMoTtpRj2H96EfBI",
  authDomain: "afc-botswana.firebaseapp.com",
  projectId: "afc-botswana",
  storageBucket: "afc-botswana.firebasestorage.app",
  messagingSenderId: "112173481312",
  appId: "1:112173481312:web:a0f416e326442f788f3205",
  measurementId: "G-LDEEHYBNGM"
};

const app  = initializeApp(firebaseConfig);
const db   = getFirestore(app);
const auth = getAuth(app);

/* ---- AUTH ---- */
export async function loginUser(email, password) {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, user: result.user };
  } catch (e) { return { ok: false, error: e.message }; }
}
export async function logoutUser() { await signOut(auth); }
export function onAuthChange(cb) { onAuthStateChanged(auth, cb); }
export async function resetPassword(email) {
  try { await sendPasswordResetEmail(auth, email); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
}

/* ---- EVENTS ---- */
export async function getEvents() {
  try {
    const q = query(collection(db, 'events'), orderBy('date', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch { return []; }
}
export function listenEvents(cb) {
  const q = query(collection(db, 'events'), orderBy('date', 'asc'));
  return onSnapshot(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
}
export async function addEvent(data) {
  try {
    const ref = await addDoc(collection(db, 'events'), { ...data, created: new Date().toISOString() });
    return { ok: true, id: ref.id };
  } catch (e) { return { ok: false, error: e.message }; }
}
export async function updateEvent(id, data) {
  try { await updateDoc(doc(db, 'events', id), data); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
}
export async function deleteEvent(id) {
  try { await deleteDoc(doc(db, 'events', id)); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
}

/* ---- REGISTRATIONS ---- */
export async function addRegistration(data) {
  try {
    await addDoc(collection(db, 'registrations'), { ...data, created: new Date().toISOString() });
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message }; }
}
export async function getRegistrations() {
  try {
    const snap = await getDocs(collection(db, 'registrations'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch { return []; }
}

/* ---- CONFIG ---- */
const DEFAULT_CONFIG = {
  hero_title:    'Welcome to Apostolic Faith Church',
  weekly_verse:  '"For where two or three gather in my name, there am I with them." — Matthew 18:20',
  about_text:    'The Apostolic Faith Church of Portland, Oregon – Botswana Branch is a vibrant community of believers dedicated to spreading the Gospel of Jesus Christ.',
  contact_email: 'contact@afcobotswana.org',
  contact_phone: '+267 75 222 415',
};
export function getDefaultConfig() { return { ...DEFAULT_CONFIG }; }
export async function getConfig() {
  try {
    const snap = await getDocs(collection(db, 'config'));
    if (snap.empty) return getDefaultConfig();
    const data = {};
    snap.docs.forEach(d => { data[d.id] = d.data().value; });
    return { ...DEFAULT_CONFIG, ...data };
  } catch { return getDefaultConfig(); }
}
export async function saveConfig(obj) {
  try {
    for (const [key, value] of Object.entries(obj)) {
      try { await updateDoc(doc(db, 'config', key), { value }); }
      catch { await addDoc(collection(db, 'config'), { value }); }
    }
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message }; }
}

/* ---- GALLERY ---- */
export async function getGallery() {
  try {
    const snap = await getDocs(collection(db, 'gallery'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch { return []; }
}
export async function addGalleryItem(data) {
  try { await addDoc(collection(db, 'gallery'), data); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
}
export async function deleteGalleryItem(id) {
  try { await deleteDoc(doc(db, 'gallery', id)); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
}
