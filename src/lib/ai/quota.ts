// Identifies the caller and counts AI questions. With FIREBASE_SERVICE_ACCOUNT the count is durable.
import { createHash } from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { createLimiter } from "./limiter";

const GUEST_PER_DAY = 3;
const USER_PER_DAY = 20;
const memory = createLimiter(86_400_000);

function admin() {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!json) return null;
  try {
    return getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(json)) });
  } catch {
    return null;
  }
}

export interface Quota {
  ok: boolean;
  remaining: number;
  /** Returns the question to the caller when the AI service failed to answer it. */
  refund?: () => Promise<void>;
}

export async function consumeQuota(token: string | null, ip: string): Promise<Quota> {
  const app = admin();
  let uid: string | null = null;
  if (app && token) uid = (await getAuth(app).verifyIdToken(token).catch(() => null))?.uid ?? null;
  const day = new Date().toISOString().slice(0, 10);
  // Guests are counted by a one-way hash so raw IP addresses are never stored.
  const key = uid ? `u_${uid}` : `g_${createHash("sha256").update(`${day}|${ip}`).digest("hex").slice(0, 32)}`;
  const limit = uid ? USER_PER_DAY : GUEST_PER_DAY;
  if (!app) {
    const result = memory(key, limit);
    return { ...result, refund: result.ok ? async () => memory.release(key) : undefined };
  }

  const db = getFirestore(app);
  const ref = db.collection("aiUsage").doc(`${day}_${key}`);
  const result = await db.runTransaction(async (tx) => {
    const used = (await tx.get(ref)).data()?.count ?? 0;
    if (used >= limit) return { ok: false, remaining: 0 };
    tx.set(ref, { count: used + 1, updatedAt: FieldValue.serverTimestamp() });
    return { ok: true, remaining: limit - used - 1 };
  });
  const refund = () =>
    db.runTransaction(async (tx) => {
      const used = (await tx.get(ref)).data()?.count ?? 0;
      if (used > 0) tx.set(ref, { count: used - 1, updatedAt: FieldValue.serverTimestamp() });
    });
  return { ...result, refund: result.ok ? refund : undefined };
}
