// services/firebase.ts -- TEMPORARY SIMPLIFIED VERSION

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { getFirestore, collection } from 'firebase/firestore';

// IMPORTANT: REPLACE WITH YOUR FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyA4gvmZw6CGgnF5Y-QnpmS7KwXnsbXjbMI",
  authDomain: "fintrack-5b3e9.firebaseapp.com",
  projectId: "fintrack-5b3e9",
  storageBucket: "fintrack-5b3e9.firebasestorage.app",
  messagingSenderId: "258557532269",
  appId: "1:258557532269:web:2703880031c0915d334764",
  measurementId: "G-HCNS9JL85Y"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app); // No persistence for this test
const db = getFirestore(app);

export const getUserCollectionRef = (uid: string, key: 'portfolio' | 'alerts' | 'transactions') =>
  collection(db, 'users', uid, key);

export const signInWithGoogleCredential = async (idToken?: string | null, accessToken?: string | null) => {
  if (!idToken && !accessToken) {
    throw new Error('Google authentication failed: missing tokens');
  }
  const credential = GoogleAuthProvider.credential(idToken || undefined, accessToken || undefined);
  return signInWithCredential(auth, credential);
};

export { auth, db };