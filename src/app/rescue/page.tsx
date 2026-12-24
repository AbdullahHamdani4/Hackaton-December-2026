import { rescueListings } from "@/lib/store";
import { Container, PageHead, Tag } from "@/components/ui";
import { ActionForm, field } from "@/components/forms";
import { createRescueAction, requestRescueAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const storage = { room: "Room temp", chilled: "Keep chilled", "hot-hold": "Hot-held" } as const;

function left(iso: string) {
  const m = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (m <= 0) return "expired";
  return m < 60 ? `${m} min left` : `${Math.floor(m / 60)} h ${m % 60} min left`;
}

export default async function Rescue() {
  const list = await rescueListings();
  return (
    <>
      <PageHead eyebrow="Food rescue" title={<>Surplus in. <em>Hunger out.</em></>}>
        Kitchens list safe surplus food with a hard collection deadline. Registered NGOs request it; the
        kitchen approves; collection is confirmed. Expired listings close automatically — nothing past its
        deadline is ever offered.
      </PageHead>
      <Container className="mt-10 grid gap-12 md:grid-cols-12">
        <ul className="divide-y divide-line border-y border-line md:col-span-8">
          {list.length === 0 && (
            <li className="py-10 text-center">
              <p className="text-[18px] font-semibold">No surplus listed right now.</p>
              <p className="mt-2 text-[14px] text-muted">Kitchens: list leftover safe food with the form and nearby NGOs can request it.</p>
            </li>
          )}
          {list.map((r) => (
            <li key={r.id} className="grid gap-5 py-7 md:grid-cols-[1fr_220px]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={r.status === "open" ? "leaf" : r.status === "expired" ? "chili" : "line"}>{r.status}</Tag>
                  <span className="eyebrow">
                    {r.kitchen} · {r.area}
                  </span>
                </div>
                <h2 className="font-semibold tracking-[-0.03em] mt-3 text-2xl">{r.food}</h2>
                <p className="mt-2 text-[14px] text-ink-2">
                  <span className="num">{r.quantity}</span> · {storage[r.storage]} · Allergens: {r.allergens}
                </p>
                <p className="num mt-1 text-[12px] text-muted">
                  Collect by {new Date(r.collectBy).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} · {left(r.collectBy)}
                  {r.requestedBy && ` · requested by ${r.requestedBy}`}
                </p>
              </div>
              {r.status === "open" && (
                <ActionForm action={requestRescueAction} submit="Request pickup">
                  <input type="hidden" name="id" value={r.id} />
                  <input name="org" required placeholder="Your organisation" className={field} />
                </ActionForm>
              )}
            </li>
          ))}
        </ul>

        <aside className="md:col-span-4">
          <div className="card p-6">
            <h2 className="font-semibold tracking-[-0.03em] text-2xl">List surplus food</h2>
            <p className="mt-2 text-[13px] text-muted">Free for every kitchen. You stay responsible for food safety.</p>
            <ActionForm action={createRescueAction} submit="List for pickup" className="mt-6">
              <input name="kitchen" required placeholder="Kitchen name" className={field} />
              <input name="food" required placeholder="What food? e.g. 30 servings chicken pulao" className={field} />
              <input name="quantity" required placeholder="Quantity" className={field} />
              <input name="area" required placeholder="Pickup area" className={field} />
              <input name="contact" required placeholder="Contact phone for pickup" className={field} />
              <select name="storage" className={field} defaultValue="room">
                <option value="room">Room temperature</option>
                <option value="chilled">Chilled</option>
                <option value="hot-hold">Hot-held</option>
              </select>
              <input name="allergens" placeholder="Allergens (nuts, dairy, gluten…)" className={field} />
              <input name="hours" type="number" min={1} max={12} required placeholder="Collection window (hours)" className={field} />
              <label className="flex gap-2 text-[13px] text-ink-2">
                <input type="checkbox" name="safe" className="mt-0.5 accent-[var(--leaf)]" />
                I confirm this food is safe, stored correctly and within its use-by time.
              </label>
            </ActionForm>
          </div>
        </aside>
      </Container>
    </>
  );
}
