import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import { getFirestore, collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDEaDp4oAgKvNxHhhV2gY3HYdYqSn_EmEk',
  authDomain: 'arvind-web-tools-2026.firebaseapp.com',
  projectId: 'arvind-web-tools-2026',
  storageBucket: 'arvind-web-tools-2026.firebasestorage.app',
  messagingSenderId: '402150801135',
  appId: '1:402150801135:web:fc10cedc4ccde98915e51a',
};

let db = null;
try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
} catch (err) {
  console.warn('Firebase init skipped:', err?.message || err);
}

function getClientId() {
  let id = localStorage.getItem('biocraft-client-id');
  if (!id) {
    id = `bc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('biocraft-client-id', id);
  }
  return id;
}

window.BioCraftFirebase = {
  async saveProUnlock(utr, template) {
    if (!db) return false;
    try {
      await addDoc(collection(db, 'biocraft_unlocks'), {
        utr: String(utr || ''),
        template: String(template || 'executive'),
        clientId: getClientId(),
        createdAt: serverTimestamp(),
      });
      return true;
    } catch (err) {
      console.warn('Firestore unlock log failed (local unlock preserved):', err?.message || err);
      return false;
    }
  },
};
