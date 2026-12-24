"use client";

import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await signOut(auth);
        await fetch("/api/session", { method: "DELETE" });
        router.push("/");
        router.refresh();
      }}
      className="text-[13px] text-ink-2 hover:text-chili"
    >
      Sign out
    </button>
  );
}
