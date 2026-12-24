import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getProfile, type Profile } from "./profiles";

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
      isAdmin:
        !!email &&
        ((t.email_verified !== false && adminEmails().includes(email)) ||
          // Local testing only: never honoured on Vercel.
          (!process.env.VERCEL && !!process.env.LOCAL_TEST_ADMIN && email === process.env.LOCAL_TEST_ADMIN.toLowerCase())),
    };
  } catch {
    return null;
  }
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifyToken(token) : null;
}

export type Account = SessionUser & { profile: Profile | null };

/** Signed-in user plus their FOODGRID profile (null until onboarding is done). */
export async function currentAccount(): Promise<Account | null> {
  const u = await currentUser();
  if (!u) return null;
  return { ...u, profile: await getProfile(u.uid) };
}

export async function requireUser(next = "/") {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

/** Signed in AND onboarded; sends people to finish their profile first. */
export async function requireAccount(next = "/") {
  const a = await currentAccount();
  if (!a) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!a.profile) redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  return a as Account & { profile: Profile };
}

export async function requireAdmin() {
  const u = await currentUser();
  if (!u) redirect("/login?next=/admin");
  if (!u.isAdmin) throw new Error("Forbidden: admin only");
  return u;
}
