import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp;

if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

export const db = getFirestore(app);

// Local dev without a real Firebase project: `npm run emulator` + NEXT_PUBLIC_USE_FIRESTORE_EMULATOR=true.
// globalThis guard: hot reload re-runs this module, and connecting twice throws.
const g = globalThis as { __firestoreEmulator?: boolean };
if (process.env.NEXT_PUBLIC_USE_FIRESTORE_EMULATOR === 'true' && !g.__firestoreEmulator) {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  g.__firestoreEmulator = true;
}
export default app;
