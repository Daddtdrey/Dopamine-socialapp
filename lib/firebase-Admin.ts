// src/lib/firebaseAdmin.ts
// This file is SERVER-ONLY.

import * as admin from 'firebase-admin';

// This parses the new key you just added to .env.local
const serviceAccount = JSON.parse(
  process.env.FIREBASE_SERVICE_ACCOUNT_KEY as string
);

/**
 * Initializes and returns the Firebase Admin app
 */
function getAdminApp() {
  // Check if the app is already initialized
  if (admin.apps.length > 0) {
    return admin.app();
  }
  
  // Initialize a new Admin app
  const app = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  return app;
}

// Get the app
const adminApp = getAdminApp();

// Export the tools our API needs
export const adminDb = admin.firestore(adminApp);
export const AdminTimestamp = admin.firestore.Timestamp;