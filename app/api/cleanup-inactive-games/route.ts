import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

const GAMES = "games";
const INACTIVE_MS = 2 * 60 * 60 * 1000; // 2 hours
const BATCH_SIZE = 500;

export async function POST() {
  const firestore = getAdminDb();
  if (!firestore) {
    return NextResponse.json({ ok: true, deleted: 0 });
  }

  const cutoff = Date.now() - INACTIVE_MS;
  const snapshot = await firestore
    .collection(GAMES)
    .where("lastActivityAt", "<", cutoff)
    .get();

  const docs = snapshot.docs;
  let deleted = 0;

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = firestore.batch();
    const chunk = docs.slice(i, i + BATCH_SIZE);
    for (const docSnap of chunk) {
      batch.delete(docSnap.ref);
      deleted++;
    }
    await batch.commit();
  }

  return NextResponse.json({ ok: true, deleted });
}
