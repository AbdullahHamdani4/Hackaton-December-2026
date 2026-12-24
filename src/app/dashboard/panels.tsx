import Link from "next/link";
import { HandHeart, Plus, Search, Utensils } from "lucide-react";
import type { Role } from "@/lib/profiles";
import { BusinessRescuePanel, NgoRescuePanel } from "@/components/rescue-panels";
import { BusinessCampaignPanel, UserPledgesPanel } from "@/components/campaign-panels";

// Role-specific dashboard panels.
export function DashboardPanels({ role, verified, uid, slug }: { role: Role; verified: boolean; uid: string; slug: string | null }) {
  const actions =
    role === "business"
      ? [
          { href: "/rescue/new", label: "Post tonight's leftovers", icon: Plus, off: !verified },
          { href: "/campaigns/new", label: "Launch a feeding campaign", icon: HandHeart, off: !verified },
          { href: "/chat", label: "Customer messages", icon: Utensils, off: false },
        ]
      : role === "ngo"
        ? [
            { href: "/rescue", label: "Find leftover food near you", icon: Search, off: !verified },
            { href: "/chat", label: "Messages", icon: Utensils, off: false },
          ]
        : [
            { href: "/discover", label: "Order from a kitchen", icon: Utensils, off: false },
            { href: "/campaigns", label: "Fund meals for people", icon: HandHeart, off: false },
            { href: "/catering", label: "Plan an order with AI", icon: Search, off: false },
          ];
  return (
    <>
    <section className="grid gap-3 sm:grid-cols-3">
      {actions.map((x) => (
        <Link
          key={x.href + x.label}
          href={x.off ? "#" : x.href}
          aria-disabled={x.off}
          className={`flex flex-col gap-3 rounded-[20px] bg-surface p-5 shadow-card ${x.off ? "pointer-events-none opacity-50" : "lift"}`}
        >
          <x.icon className="size-5 text-chili" />
          <span className="text-[15px] font-semibold leading-snug">{x.label}</span>
          {x.off && <span className="text-[12px] text-muted">After verification</span>}
        </Link>
      ))}
    </section>
    {role === "business" && verified && <BusinessRescuePanel slug={slug || uid} />}
    {role === "business" && verified && slug && <BusinessCampaignPanel slug={slug} />}
    {role === "ngo" && verified && <NgoRescuePanel uid={uid} />}
    <UserPledgesPanel uid={uid} />
    </>
  );
}
