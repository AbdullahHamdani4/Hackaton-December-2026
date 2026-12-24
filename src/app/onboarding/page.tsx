import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { businesses } from "@/lib/businesses";
import { OnboardForm } from "./form";

export const dynamic = "force-dynamic";

export default async function Onboarding({ searchParams }: PageProps<"/onboarding">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/dashboard";
  const a = await currentAccount();
  if (!a) redirect(`/login?next=${encodeURIComponent(`/onboarding?next=${next}`)}`);
  if (a.profile && !sp.edit) redirect(next);
  return (
    <div className="mx-auto max-w-xl px-5 py-14">
      <p className="text-[13px] font-medium text-chili">One last step</p>
      <h1 className="mt-2 text-[36px] font-semibold leading-tight tracking-[-0.03em]">{a.profile ? "Update your account" : "Set up your account"}</h1>
      <p className="mt-2 text-[15px] text-ink-2">Tell us who you are so we show you the right tools.</p>
      <div className="mt-8">
        <OnboardForm next={next} defaultName={a.profile?.name ?? a.name ?? ""} listings={businesses.map((b) => ({ slug: b.slug, name: b.name }))} />
      </div>
    </div>
  );
}
