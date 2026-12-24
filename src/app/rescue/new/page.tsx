import Link from "next/link";
import { requireAccount } from "@/lib/auth";
import { isVerified } from "@/lib/profiles";
import { Container, PageHead } from "@/components/ui";
import { NewListingForm } from "./form";

export const dynamic = "force-dynamic";

export default async function NewListing() {
  const { profile: p } = await requireAccount("/rescue/new");
  const ok = p.role === "business" && isVerified(p);
  return (
    <>
      <PageHead eyebrow="Food rescue" title={<>Post tonight&apos;s <em>leftovers.</em></>}>
        Verified NGOs nearby will see this and request it. You decide who gets it.
      </PageHead>
      <Container className="max-w-3xl pb-16">
        {ok ? (
          <NewListingForm area={p.area ?? ""} address={p.address ?? ""} phone={p.phone} />
        ) : (
          <div className="rounded-[20px] bg-surface p-8 shadow-card">
            <p className="text-[18px] font-semibold">
              {p.role !== "business" ? "Only business accounts can post leftovers." : "Your business is awaiting verification."}
            </p>
            <p className="mt-2 text-[14px] text-ink-2">
              {p.role !== "business"
                ? "Bakeries, restaurants, caterers and home chefs can register a business account."
                : "FOODGRID checks every business before it can post. You'll be able to post as soon as you're verified."}
            </p>
            <Link href="/rescue" className="mt-5 inline-block text-[14px] text-chili underline">Back to food rescue</Link>
          </div>
        )}
      </Container>
    </>
  );
}
