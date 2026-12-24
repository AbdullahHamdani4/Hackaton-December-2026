"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase-client";
import { field } from "@/components/forms";

const friendly = (code: string) =>
  ({
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/email-already-in-use": "An account with this email already exists — sign in instead.",
    "auth/weak-password": "Use at least 6 characters.",
    "auth/invalid-email": "That email doesn't look right.",
    "auth/popup-closed-by-user": "Google sign-in was closed.",
    "auth/too-many-requests": "Too many attempts. Try again in a few minutes.",
    "auth/unauthorized-domain": "This domain isn't allowed for sign-in yet.",
  })[code] ?? "Something went wrong. Please try again.";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function finish() {
    const u = auth.currentUser;
    if (!u) return;
    const token = await u.getIdToken();
    await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
    router.replace(`/onboarding?next=${encodeURIComponent(next)}`);
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const name = String(f.get("name") || "").trim();
        if (name) await updateProfile(cred.user, { displayName: name });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      await finish();
    } catch (err) {
      setMsg({ ok: false, text: friendly((err as { code?: string }).code ?? "") });
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setMsg(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      await finish();
    } catch (err) {
      setMsg({ ok: false, text: friendly((err as { code?: string }).code ?? "") });
    } finally {
      setBusy(false);
    }
  }

  async function reset(form: HTMLFormElement | null) {
    const email = form ? String(new FormData(form).get("email") || "") : "";
    if (!email) return setMsg({ ok: false, text: "Enter your email first." });
    try {
      await sendPasswordResetEmail(auth, email);
      setMsg({ ok: true, text: "Reset link sent if that account exists." });
    } catch (err) {
      setMsg({ ok: false, text: friendly((err as { code?: string }).code ?? "") });
    }
  }

  return (
    <div>
      <div className="flex gap-6 border-b border-line text-[15px]">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`-mb-px border-b-2 pb-3 ${mode === m ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={google}
        disabled={busy}
        className="mt-8 flex w-full items-center justify-center gap-3 rounded-full border border-ink py-3 text-[15px] hover:bg-ink hover:text-paper disabled:opacity-60 transition-colors"
      >
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
          <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
        </svg>
        Continue with Google
      </button>

      <div className="my-6 flex items-center gap-4 text-[12px] text-muted">
        <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {mode === "signup" && <input name="name" placeholder="Your name" autoComplete="name" className={field} />}
        <input name="email" type="email" required placeholder="Email" autoComplete="email" className={field} />
        <input
          name="password"
          type="password"
          required
          minLength={6}
          placeholder="Password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={field}
        />
        <button
          disabled={busy}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3 text-[15px] text-paper hover:bg-chili disabled:opacity-60 transition-colors"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
        {mode === "signin" && (
          <button type="button" onClick={(e) => reset(e.currentTarget.form)} className="link-u text-[13px] text-muted">
            Forgot password?
          </button>
        )}
      </form>
      {msg && <p className={`mt-4 text-[14px] ${msg.ok ? "text-leaf" : "text-chili-ink"}`}>{msg.text}</p>}
    </div>
  );
}
