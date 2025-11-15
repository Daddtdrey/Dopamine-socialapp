// src/lib/firebaseClient.ts
// This file is CLIENT-ONLY.

import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// We import the *types* separately
import type { FirebaseApp } from "firebase/app";
import type { Firestore } from "firebase/firestore";
import type { Auth } from "firebase/auth";

// --- CLIENT-SIDE CONFIG ---
const clientConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/**
 * Initializes and returns the Firebase Client app
 */
function getClientApp(): { app: FirebaseApp; db: Firestore; auth: Auth } {
  // Check if the app is already initialized
  if (getApps().length > 0) {
    const app = getApp();
    const db = getFirestore(app);
    const auth = getAuth(app);
    return { app, db, auth };
  }

  // Initialize a new Client app
  const app = initializeApp(clientConfig);
  const db = getFirestore(app);
  const auth = getAuth(app);
  return { app, db, auth };
}

// Export the client tools
export const { db, auth } = getClientApp();