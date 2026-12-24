import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { requireAccount } from "@/lib/auth";
import { isVerified } from "@/lib/profiles";
import { allThreads, threadsForBusiness, threadsForUser, type Thread } from "@/lib/chat";
import { Container, PageHead } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Messages · FOODGRID" };

function Row({ t, title, unread }: { t: Thread; title: string; unread: boolean }) {
  return (
    <Link href={`/chat/${t.id}`} className="flex items-center gap-4 rounded-[20px] border border-line bg-surface p-4 shadow-card transition hover:shadow-lift">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-canvas text-[15px] font-semibold text-ink">{title.slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={`truncate text-[15px] ${unread ? "font-semibold text-ink" : "font-medium text-ink"}`}>{title}</span>
          {unread && <span className="size-2 shrink-0 rounded-full bg-chili" aria-label="Unread" />}
        </div>
        <p className="truncate text-[13px] text-muted">{t.lastMessage || "No messages yet"}</p>
      </div>
      <span className="num shrink-0 text-[12px] text-muted">{new Date(t.lastAt).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}</span>
    </Link>
  );
}

function Section({ title, children, empty }: { title: string; children: React.ReactNode[]; empty: string }) {
  return (
    <section className="mt-8">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">{title}</h2>
      <div className="mt-3 grid gap-3">{children.length ? children : <p className="rounded-[20px] border border-dashed border-line p-6 text-[14px] text-ink-2">{empty}</p>}</div>
    </section>
  );
}

export default async function ChatInbox() {
  const a = await requireAccount("/chat");
  const mine = (await threadsForUser(a.uid)).filter((t) => t.lastMessage);
  const ownSlug = a.profile.role === "business" && isVerified(a.profile) ? a.profile.claimSlug : undefined;
  const biz = ownSlug ? await threadsForBusiness(ownSlug) : [];
  const admin = a.isAdmin ? (await allThreads()).filter((t) => t.lastMessage) : [];

  return (
    <Container>
      <PageHead eyebrow="Messages" title="Your conversations">
        Talk to kitchens about food for your event, agree on an offer, and follow the order.
      </PageHead>
      {ownSlug && (
        <Section title="Customers messaging your kitchen" empty="No customer messages yet.">
          {biz.map((t) => <Row key={t.id} t={t} title={t.userName} unread={t.unreadForBusiness} />)}
        </Section>
      )}
      {a.profile.role === "business" && !ownSlug && (
        <p className="mt-6 rounded-[20px] bg-saffron-soft p-4 text-[14px] text-ink-2">Customer messages for your kitchen appear here once FOODGRID verifies your business and its claimed listing.</p>
      )}
      <Section title="Kitchens you contacted" empty="You haven't messaged any kitchen yet. Open a business page and press Message.">
        {mine.map((t) => <Row key={t.id} t={t} title={t.businessName} unread={t.unreadForUser} />)}
      </Section>
      {a.isAdmin && (
        <Section title="All conversations (admin)" empty="No conversations on FOODGRID yet.">
          {admin.map((t) => <Row key={t.id} t={t} title={`${t.userName} → ${t.businessName}`} unread={false} />)}
        </Section>
      )}
      {!mine.length && !biz.length && (
        <div className="mt-10 flex items-center gap-2 text-[14px] text-muted">
          <MessageCircle className="size-4" /> <Link href="/discover" className="underline">Find a kitchen</Link>
        </div>
      )}
    </Container>
  );
}
