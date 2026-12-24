import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAccount } from "@/lib/auth";
import { canAccess, getThread, markRead, messages, ownerOf } from "@/lib/chat";
import { Container } from "@/components/ui";
import { ThreadView } from "./thread";

export const dynamic = "force-dynamic";

export default async function ChatThread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await requireAccount(`/chat/${id}`);
  const t = await getThread(decodeURIComponent(id));
  if (!t) notFound();
  const side = await canAccess(a, t);
  if (!side) notFound();
  if (side !== "admin") await markRead(t, side);
  const [msgs, owner] = await Promise.all([messages(t.id), ownerOf(t.businessSlug)]);
  const other = side === "business" ? t.userName : t.businessName;

  return (
    <Container>
      <div className="mx-auto max-w-3xl py-6">
        <Link href="/chat" className="inline-flex items-center gap-1 text-[14px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Messages
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-[26px] font-semibold tracking-tight">{other}</h1>
          {side !== "business" && (
            <Link href={`/business/${t.businessSlug}`} className="text-[13px] text-ink-2 underline">View kitchen</Link>
          )}
        </div>
        {!owner && (
          <p className="mt-3 rounded-[16px] bg-saffron-soft p-3 text-[13px] text-ink-2">
            This kitchen hasn&apos;t joined yet — FOODGRID will contact them and they&apos;ll reply here.
          </p>
        )}
        {side === "admin" && <p className="mt-3 rounded-[16px] bg-canvas p-3 text-[13px] text-muted">Admin view — read only.</p>}
        <ThreadView threadId={t.id} side={side} messages={msgs} />
      </div>
    </Container>
  );
}
