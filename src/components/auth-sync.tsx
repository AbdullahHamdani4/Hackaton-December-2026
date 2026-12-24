"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { onIdTokenChanged } from "firebase/auth";
import { auth } from "@/lib/firebase-client";

// Keeps the server session cookie in step with Firebase's (auto-refreshing) ID token.
export function AuthSync() {
  const router = useRouter();
  useEffect(() => {
    return onIdTokenChanged(auth, async (u) => {
      if (u) {
        const token = await u.getIdToken();
        await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
      } else {
        await fetch("/api/session", { method: "DELETE" });
      }
      router.refresh();
    });
  }, [router]);
  return null;
}
