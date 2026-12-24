import Link from "next/link";
import { businesses, typeLabel, type BusinessType } from "@/lib/businesses";
import { Container, PageHead, Tag } from "@/components/ui";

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

  return (
    <>
      <PageHead eyebrow="Discover" title="Karachi's kitchens">
        Every listing shows where its information came from. Listings marked{" "}
        <em>Unclaimed</em> were compiled from public sources; the owner hasn&apos;t joined yet.
      </PageHead>
      <Container className="mt-8">
        <form className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <Link
                key={f.key}
                href={f.key === "all" ? `/discover${q ? `?q=${encodeURIComponent(q)}` : ""}` : `/discover?type=${f.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className={`rounded-full border px-4 py-1.5 text-[13px] transition-colors ${
                  type === f.key ? "border-ink bg-ink text-paper" : "border-line-strong hover:border-ink"
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>
          {type !== "all" && <input type="hidden" name="type" value={type} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search dish, area, kitchen…"
            className="w-full border-b border-ink bg-transparent py-2 text-[15px] outline-none placeholder:text-muted md:w-80"
          />
        </form>

        <ul className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => (
            <li key={b.slug} className="bg-card">
              <Link href={`/business/${b.slug}`} className="group flex h-full flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="eyebrow">
                    {typeLabel[b.type]} · {b.area}
                  </span>
                  <Tag>Unclaimed</Tag>
                </div>
                <h2 className="display mt-5 text-[34px] group-hover:text-chili transition-colors">{b.name}</h2>
                <p className="mt-2 text-[14px] text-ink-2">{b.specialty}</p>
                <p className="mt-4 line-clamp-2 text-[13px] text-muted">{b.dishes.join(" · ")}</p>
                <div className="mt-auto flex items-end justify-between pt-6 text-[13px]">
                  <span className="num">
                    {b.google ? (
                      <>
                        ★ {b.google.rating.toFixed(1)}{" "}
                        <span className="text-muted">Google · {b.google.reviews.toLocaleString()}</span>
                      </>
                    ) : (
                      <span className="text-muted">No Google listing</span>
                    )}
                  </span>
                  <span className="num text-muted">{b.portionFrom ? `from Rs ${b.portionFrom.toLocaleString()}` : "price on request"}</span>
                </div>
              </Link>
            </li>
          ))}
          {list.length === 0 && (
            <li className="bg-card p-10 text-[15px] text-muted sm:col-span-2 lg:col-span-3">
              Nothing matches that yet. Try another dish or area.
            </li>
          )}
        </ul>
      </Container>
    </>
  );
}
