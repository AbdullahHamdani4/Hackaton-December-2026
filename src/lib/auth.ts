import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createRemoteJWKSet, jwtVerify } from "jose";

// Firebase ID tokens are RS256 JWTs signed by Google. Verifying them needs only
// the project ID and Google's public keys — the same checks firebase-admin does.
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export const SESSION_COOKIE = "fg_session";

export type SessionUser = { uid: string; email: string | null; name: string | null; isAdmin: boolean };

const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload: t } = await jwtVerify<{ email?: string; email_verified?: boolean; name?: string }>(token, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ["RS256"],
    });
    if (!t.sub) return null;
    const email = t.email?.toLowerCase() ?? null;
    return {
      uid: t.sub,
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
