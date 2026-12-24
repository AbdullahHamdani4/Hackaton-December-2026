import { Check } from "lucide-react";
import { bankDetails, plans } from "@/lib/plans";
import { Container, PageHead } from "@/components/ui";
import { ActionForm, field } from "@/components/forms";
import { submitPaymentAction } from "@/app/actions";

export default async function ForBusiness({ searchParams }: PageProps<"/for-business">) {
  const sp = await searchParams;
  const chosen = plans.find((p) => p.id === sp.plan && p.price > 0);
  return (
    <>
      <PageHead eyebrow="For kitchens" title={<>Grow with the grid.</>}>
        List free. Two promotions a month, free. Upgrade when you want featured placement, analytics and
        more catering leads. Paid placement is always labelled “Sponsored”.
      </PageHead>
      <Container className="mt-10">
        <div className="grid gap-px border border-ink bg-ink md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.id} className={`flex flex-col p-7 ${p.id === "pro" ? "bg-card" : "bg-paper"}`}>
              <p className="eyebrow">{p.name}</p>
              <p className="num mt-4 text-[40px] leading-none">
                {p.price ? `Rs ${p.price.toLocaleString()}` : "Free"}
                {p.price > 0 && <span className="text-[14px] text-muted"> / month</span>}
              </p>
              <ul className="mt-6 space-y-2 text-[14px] text-ink-2">
                {p.perks.map((k) => (
                  <li key={k} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-leaf" /> {k}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                {p.price > 0 ? (
                  <a
                    href={`/for-business?plan=${p.id}#pay`}
                    className="block rounded-full bg-ink px-5 py-2.5 text-center text-[14px] text-paper hover:bg-chili transition-colors"
                  >
                    Subscribe
                  </a>
                ) : (
                  <p className="text-center text-[13px] text-muted">Included when you claim your listing</p>
                )}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-muted">Prices are initial assumptions and configurable by FOODGRID admins.</p>

        {chosen && (
          <section id="pay" className="mt-16 grid gap-12 border-t border-ink pt-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="eyebrow">Step 1 · Bank transfer</p>
              <h2 className="font-semibold tracking-[-0.03em] mt-3 text-2xl">
                Pay Rs {chosen.price.toLocaleString()} for {chosen.name}
              </h2>
              <dl className="mt-6 divide-y divide-line border-y border-line text-[15px]">
                {[
                  ["Bank", bankDetails.bank],
                  ["Account title", bankDetails.title],
                  ["Account no.", bankDetails.account],
                  ["IBAN", bankDetails.iban],
                  ["Amount", `Rs ${chosen.price.toLocaleString()}`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="num">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="md:col-span-7">
              <p className="eyebrow">Step 2 · Upload proof</p>
              <ActionForm action={submitPaymentAction} submit="Submit payment" className="mt-4">
                <input type="hidden" name="plan" value={chosen.id} />
                <input name="business" required placeholder="Business name" className={field} />
                <input name="reference" required placeholder="Transaction / reference ID" className={field} />
                <label className="block border border-dashed border-line-strong p-5 text-[14px] text-ink-2">
                  Payment screenshot (PNG / JPG, max 3 MB)
                  <input name="screenshot" type="file" required accept="image/png,image/jpeg,image/webp" className="mt-3 block text-[13px]" />
                </label>
                <p className="text-[12px] text-muted">
                  Your plan activates only after an admin confirms the payment. AI reads the screenshot to help the admin,
                  but never approves payments by itself.
                </p>
              </ActionForm>
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
