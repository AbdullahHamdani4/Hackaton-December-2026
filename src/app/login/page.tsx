import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in — FOODGRID" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  if (await currentUser()) redirect(next);
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-[1240px] gap-16 px-5 py-16 md:grid-cols-2 md:px-8 md:py-24">
      <div>
        <p className="eyebrow">Your account</p>
        <h1 className="display mt-4 text-6xl md:text-7xl">
          Welcome to
          <br />
          <em className="text-chili">the grid.</em>
        </h1>
        <p className="mt-6 max-w-sm text-[16px] leading-relaxed text-ink-2">
          Sign in to request catering quotes, run meal campaigns, list surplus food or manage your kitchen.
        </p>
      </div>
      <div className="max-w-md md:pt-6">
        <LoginForm next={next} />
      </div>
    </div>
  );
}
