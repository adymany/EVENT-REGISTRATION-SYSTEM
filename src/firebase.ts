import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCbsdyrz7nX7ot1BC_CJSMTPTvK5H0WQCQ",
  authDomain: "kgn-bagi-booking-777.firebaseapp.com",
  projectId: "kgn-bagi-booking-777",
  storageBucket: "kgn-bagi-booking-777.firebasestorage.app",
  messagingSenderId: "1063675440471",
  appId: "1:1063675440471:web:9ecc19a70df85de1e4e212"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Firestore with persistent local cache for offline-first operation.
// All writes are cached locally and auto-synced when connectivity returns.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});
