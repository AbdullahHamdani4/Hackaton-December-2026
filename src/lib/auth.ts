import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// Verifying Firebase ID tokens only needs the project ID (Google's public
// signing keys are fetched automatically) — no service-account secret required.
const adminApp = getApps()[0] ?? initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });

export const SESSION_COOKIE = "fg_session";

export type SessionUser = { uid: string; email: string | null; name: string | null; isAdmin: boolean };

const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const t = await getAuth(adminApp).verifyIdToken(token);
    const email = t.email?.toLowerCase() ?? null;
    return {
      uid: t.uid,
      email,
      name: (t.name as string | undefined) ?? null,
      // Role comes from the server-side allowlist, never from the client.
      isAdmin: !!email && t.email_verified !== false && adminEmails().includes(email),
    };
  } catch {
    return null;
  }
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifyToken(token) : null;
}

export async function requireUser(next = "/") {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin() {
  const u = await currentUser();
  if (!u) redirect("/login?next=/admin");
  if (!u.isAdmin) throw new Error("Forbidden: admin only");
  return u;
}
