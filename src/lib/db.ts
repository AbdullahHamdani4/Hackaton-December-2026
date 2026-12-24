import "server-only";
import { SignJWT, importPKCS8 } from "jose";

// Tiny document store. In production it talks to Firestore's REST API using a
// service account (FIREBASE_SERVICE_ACCOUNT, server-only env). Without it
// (local dev) it falls back to process memory so the app still runs.
// Each record is stored as one document with a single JSON field.

type SA = { client_email: string; private_key: string; project_id: string };

function serviceAccount(): SA | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const sa = JSON.parse(raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8")) as SA;
    sa.private_key = sa.private_key.replace(/\\n/g, "\n");
    return sa;
  } catch {
    console.error("FIREBASE_SERVICE_ACCOUNT is not valid JSON");
    return null;
  }
}

const g = globalThis as unknown as { __fgMem?: Map<string, Map<string, unknown>>; __fgTok?: { t: string; exp: number } };
const mem = (c: string) => {
  g.__fgMem ??= new Map();
  if (!g.__fgMem.has(c)) g.__fgMem.set(c, new Map());
  return g.__fgMem.get(c)!;
};

async function token(sa: SA) {
  if (g.__fgTok && g.__fgTok.exp > Date.now() + 60_000) return g.__fgTok.t;
  const key = await importPKCS8(sa.private_key, "RS256");
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/datastore" })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  if (!r.ok) throw new Error(`Firestore auth failed (${r.status})`);
  const j = (await r.json()) as { access_token: string; expires_in: number };
  g.__fgTok = { t: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

const base = (sa: SA) => `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`;

async function fs(sa: SA, path: string, init?: RequestInit) {
  const r = await fetch(`${base(sa)}/${path}`, {
    ...init,
    cache: "no-store",
    headers: { authorization: `Bearer ${await token(sa)}`, "content-type": "application/json", ...init?.headers },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Firestore ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

type FsDoc = { fields?: { json?: { stringValue?: string } } };
const decode = <T,>(d: FsDoc) => JSON.parse(d.fields?.json?.stringValue ?? "null") as T;

export const persistent = () => serviceAccount() !== null;

export async function list<T>(col: string): Promise<T[]> {
  const sa = serviceAccount();
  if (!sa) return [...mem(col).values()] as T[];
  const out: T[] = [];
  let pageToken = "";
  do {
    const j = (await fs(sa, `${col}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ""}`)) as { documents?: FsDoc[]; nextPageToken?: string } | null;
    for (const d of j?.documents ?? []) out.push(decode<T>(d));
    pageToken = j?.nextPageToken ?? "";
  } while (pageToken);
  return out;
}

export async function get<T>(col: string, id: string): Promise<T | null> {
  const sa = serviceAccount();
  if (!sa) return (mem(col).get(id) as T) ?? null;
  const d = (await fs(sa, `${col}/${encodeURIComponent(id)}`)) as FsDoc | null;
  return d ? decode<T>(d) : null;
}

export async function put<T extends { id: string }>(col: string, v: T): Promise<T> {
  const sa = serviceAccount();
  if (!sa) {
    mem(col).set(v.id, structuredClone(v));
    return v;
  }
  await fs(sa, `${col}/${encodeURIComponent(v.id)}`, {
    method: "PATCH",
    body: JSON.stringify({ fields: { json: { stringValue: JSON.stringify(v) } } }),
  });
  return v;
}
