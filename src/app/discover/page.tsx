import Link from "next/link";
import { Search, Star } from "lucide-react";
import { businesses, typeLabel, type BusinessType } from "@/lib/businesses";
import { Container, PageHead, Tag } from "@/components/ui";
import { Monogram } from "@/components/monogram";

const filters: { key: "all" | BusinessType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "restaurant", label: "Restaurants" },
  { key: "bakery", label: "Bakeries" },
  { key: "caterer", label: "Caterers" },
  { key: "home_chef", label: "Home chefs" },
];

export default async function Discover({ searchParams }: PageProps<"/discover">) {
  const sp = await searchParams;
  const type = (typeof sp.type === "string" ? sp.type : "all") as "all" | BusinessType;
  const q = typeof sp.q === "string" ? sp.q.toLowerCase().trim() : "";
  const list = businesses.filter(
    (b) =>
      (type === "all" || b.type === type) &&
      (!q || `${b.name} ${b.specialty} ${b.area} ${b.dishes.join(" ")}`.toLowerCase().includes(q)),
  );
  const qs = (t: string) => {
    const p = new URLSearchParams();
    if (t !== "all") p.set("type", t);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/discover?${s}` : "/discover";
  };

  return (
    <>
      <PageHead eyebrow="Discover" title={<>Karachi&apos;s kitchens, <em>with sources.</em></>}>
        Listings marked Unclaimed were compiled from public information — the owner hasn&apos;t joined yet.
      </PageHead>
      <Container>
        <div className="sticky top-16 z-30 -mx-5 flex flex-col gap-3 bg-canvas/90 px-5 py-4 backdrop-blur md:mx-0 md:flex-row md:items-center md:justify-between md:px-0">
          <div className="flex gap-1.5 overflow-x-auto">
            {filters.map((f) => (
              <Link
                key={f.key}
                href={qs(f.key)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-[14px] transition-colors ${
                  type === f.key ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-soft hover:text-ink"
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>
          <form className="relative md:w-80">
            {type !== "all" && <input type="hidden" name="type" value={type} />}
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Biryani, Clifton, brownies…"
              aria-label="Search kitchens"
              className="w-full rounded-full border border-line bg-surface py-2.5 pl-11 pr-4 text-[14px] outline-none placeholder:text-muted focus:border-ink"
            />
          </form>
        </div>

        <p className="mt-2 text-[13px] text-muted">{list.length} kitchens</p>
        <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => (
            <li key={b.slug}>
              <Link href={`/business/${b.slug}`} className="group flex h-full flex-col rounded-[20px] bg-surface p-6 shadow-card lift">
                <div className="flex items-start justify-between gap-3">
                  <Monogram name={b.name} type={b.type} />
                  <Tag>Unclaimed</Tag>
                </div>
                <h2 className="mt-5 text-[20px] font-semibold tracking-tight group-hover:text-chili transition-colors">{b.name}</h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  {typeLabel[b.type]} · {b.area}
                </p>
                <p className="mt-3 text-[14px] text-ink-2">{b.specialty}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {b.dishes.slice(0, 3).map((d) => (
                    <span key={d} className="rounded-full bg-canvas px-2.5 py-1 text-[12px] text-ink-2">
                      {d}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-line pt-4 mt-6 text-[13px]">
                  {b.google ? (
                    <span className="flex items-center gap-1.5">
                      <Star className="size-3.5 fill-saffron text-saffron" />
                      <span className="num font-medium">{b.google.rating.toFixed(1)}</span>
                      <span className="text-muted">Google · {b.google.reviews.toLocaleString()}</span>
                    </span>
                  ) : (
                    <span className="text-muted">No Google listing</span>
                  )}
                  <span className="num text-ink-2">{b.portionFrom ? `from Rs ${b.portionFrom.toLocaleString()}` : "Price on request"}</span>
                </div>
              </Link>
            </li>
          ))}
          {list.length === 0 && (
            <li className="rounded-[20px] bg-surface p-10 text-center text-[15px] text-muted shadow-card sm:col-span-2 lg:col-span-3">
              Nothing matches that yet. Try another dish or area.
            </li>
          )}
        </ul>
      </Container>
    </>
  );
}
