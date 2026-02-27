import * as admin from "firebase-admin";
import type { Firestore } from "firebase-admin/firestore";

let db: Firestore | null = null;

/**
 * Returns Firestore Admin instance, or null if credentials are not configured.
 * Set FIREBASE_SERVICE_ACCOUNT_JSON (stringified JSON key) in env for server-side cleanup.
 */
export function getAdminDb(): Firestore | null {
  if (db !== null) return db;
  const key = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!key) return null;
  try {
    const cred = JSON.parse(key) as admin.ServiceAccount;
    if (!admin.apps.length) {
      admin.initializeApp({ credential: admin.credential.cert(cred) });
    }
    db = admin.firestore();
    return db;
  } catch {
    return null;
  }
}
