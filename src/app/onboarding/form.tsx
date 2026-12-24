"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Building2, HandHeart, Loader2, Upload, User } from "lucide-react";
import { onboardAction } from "./actions";
import { shrinkImage } from "@/lib/shrink-image";

type Opt = { slug: string; name: string };

const roles = [
  { id: "user", icon: User, title: "I want to order or donate", text: "Browse kitchens, order food, fund meals, chat with businesses." },
  { id: "business", icon: Building2, title: "I run a food business", text: "Restaurant, bakery, home chef or caterer. Get orders, post leftovers, launch campaigns." },
  { id: "ngo", icon: HandHeart, title: "I represent an NGO", text: "Collect surplus food from nearby kitchens for people in need." },
] as const;

const input = "w-full rounded-xl border border-line bg-surface px-4 py-3 text-[15px] outline-none focus:border-ink placeholder:text-muted";

function ImagePick({ name, label, hint }: { name: string; label: string; hint: string }) {
  const [data, setData] = useState("");
  const [err, setErr] = useState("");
  return (
    <label className="block cursor-pointer rounded-xl border border-dashed border-line-strong bg-surface p-4 hover:border-ink">
      <input type="hidden" name={name} value={data} />
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            setErr("");
            setData(await shrinkImage(f));
          } catch (x) {
            setErr((x as Error).message);
          }
        }}
      />
      <div className="flex items-center gap-4">
        {data ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data} alt="" className="size-14 rounded-lg object-cover" />
        ) : (
          <span className="grid size-14 place-items-center rounded-lg bg-canvas">
            <Upload className="size-5 text-muted" />
          </span>
        )}
        <div>
          <p className="text-[14px] font-medium">{label}</p>
          <p className="text-[12.5px] text-muted">{data ? "Added — tap to change" : hint}</p>
          {err && <p className="text-[12.5px] text-chili-ink">{err}</p>}
        </div>
      </div>
    </label>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-chili py-3.5 text-[15px] font-medium text-white hover:bg-chili-ink disabled:opacity-60">
      {pending && <Loader2 className="size-4 animate-spin" />} Continue
    </button>
  );
}

export function OnboardForm({ next, defaultName, listings }: { next: string; defaultName: string; listings: Opt[] }) {
  const [state, run] = useActionState(onboardAction, null);
  const [role, setRole] = useState<"user" | "business" | "ngo">("user");
  return (
    <form action={run} className="space-y-6">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="role" value={role} />
      <fieldset className="grid gap-3">
        <legend className="mb-3 text-[14px] font-medium">Account type</legend>
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRole(r.id)}
            aria-pressed={role === r.id}
            className={`flex items-start gap-4 rounded-2xl border p-4 text-left transition-colors ${role === r.id ? "border-ink bg-surface shadow-card" : "border-line bg-surface/60 hover:border-line-strong"}`}
          >
            <r.icon className={`mt-0.5 size-5 shrink-0 ${role === r.id ? "text-chili" : "text-muted"}`} />
            <span>
              <span className="block text-[15px] font-semibold">{r.title}</span>
              <span className="block text-[13px] text-muted">{r.text}</span>
            </span>
          </button>
        ))}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" required defaultValue={defaultName} placeholder="Your full name" className={input} />
        <input name="phone" required inputMode="tel" placeholder="Mobile, e.g. 03001234567" className={input} />
      </div>

      {role !== "user" && (
        <div className="space-y-3 rounded-2xl bg-canvas-2/60 p-4">
          <p className="text-[13px] text-ink-2">
            {role === "ngo"
              ? "NGOs are verified by FOODGRID before they can request food. This usually takes a few hours."
              : "Businesses are verified by FOODGRID before going live. You can set up your page meanwhile."}
          </p>
          <input name="orgName" required placeholder={role === "ngo" ? "NGO name" : "Business name"} className={input} />
          {role === "business" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <select name="kind" defaultValue="restaurant" className={input}>
                <option value="restaurant">Restaurant</option>
                <option value="bakery">Bakery</option>
                <option value="home_chef">Home chef</option>
                <option value="caterer">Caterer</option>
              </select>
              <select name="claimSlug" defaultValue="" className={input}>
                <option value="">Not listed yet — create new</option>
                {listings.map((l) => (
                  <option key={l.slug} value={l.slug}>
                    I own: {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="area" required placeholder="Area, e.g. Gulshan-e-Iqbal" className={input} />
            {role === "business" && <input name="payout" placeholder="Account for campaign donations, e.g. JazzCash 03xx… (optional)" className={input} />}
            <input name="regNumber" required={role === "ngo"} placeholder={role === "ngo" ? "Registration number" : "NTN (optional)"} className={input} />
          </div>
          <input name="address" placeholder="Full address" className={input} />
          <ImagePick
            name="proof"
            label={role === "ngo" ? "Registration certificate photo" : "Proof you run this business"}
            hint={role === "ngo" ? "Clear photo of the certificate" : "Shop board, menu card, food licence or NTN"}
          />
          {role === "business" && <ImagePick name="logo" label="Logo (optional)" hint="Square image works best" />}
        </div>
      )}

      {state && !state.ok && <p className="rounded-xl bg-chili-soft px-4 py-3 text-[14px] text-chili-ink">{state.message}</p>}
      <Submit />
    </form>
  );
}
