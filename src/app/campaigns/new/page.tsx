import Link from "next/link";
import { currentAccount } from "@/lib/auth";
import { isVerified } from "@/lib/profiles";
import { Container, PageHead } from "@/components/ui";
import { Gate } from "@/components/gate";
import { CampaignForm, Field, PhotoPicker, input } from "@/components/campaign-forms";
import { createCampaignAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewCampaign() {
  const me = await currentAccount();
  const p = me?.profile ?? null;
  const blocked = !me
    ? null
    : !p
      ? { title: "Finish your profile", text: "Tell us who you are first.", href: "/onboarding?next=/campaigns/new", cta: "Finish profile" }
      : p.role !== "business"
        ? { title: "Business accounts only", text: "Only verified restaurants, bakeries, caterers and home chefs can launch campaigns. You can still fund one, or ask a restaurant to feed people for you.", href: "/campaigns/request", cta: "Ask a restaurant instead" }
        : !isVerified(p)
          ? { title: "Verification pending", text: "FOODGRID must verify your business before you can launch campaigns. We'll notify you on your dashboard.", href: "/dashboard", cta: "Go to dashboard" }
          : !p.claimSlug
            ? { title: "Link your listing", text: "Claim your business listing first so funders can see who is cooking.", href: "/dashboard", cta: "Go to dashboard" }
            : null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHead eyebrow="Launch a campaign" title={<>Cook for people, <em>funded by Karachi.</em></>}>
        Tell funders what you will cook, for how many, and where. FOODGRID reviews it, then it goes live. Once fully funded you cook,
        distribute and upload a video — every funder sees it.
      </PageHead>
      <Container className="pb-16">
        <div className="max-w-2xl rounded-[24px] bg-surface p-6 shadow-card md:p-8">
          {blocked && <p className="mb-5 rounded-xl bg-saffron-soft p-3 text-[13px] text-[#7a5310]">{blocked.text} <Link href={blocked.href} className="underline">{blocked.cta}</Link></p>}
          <Gate id="campaign-new" signedIn={!!me} blocked={blocked}>
            <CampaignForm action={createCampaignAction} submit="Submit for review" done="View your campaign">
              <Field label="Title"><input name="title" required maxLength={120} placeholder="This Saturday we're feeding 30 people in Lyari" className={input} /></Field>
              <Field label="Menu"><input name="menu" required placeholder="Chicken biryani + raita" className={input} /></Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Cost per meal" hint="Rs"><input name="mealPrice" type="number" required min={50} placeholder="300" className={input} /></Field>
                <Field label="Meal target"><input name="targetMeals" type="number" required min={1} placeholder="30" className={input} /></Field>
                <Field label="Date"><input name="date" type="date" required min={today} className={input} /></Field>
                <Field label="Distribution area / place"><input name="area" required placeholder="Near Lyari General Hospital" className={input} /></Field>
              </div>
              <Field label="Who is it for?"><input name="forWhom" required placeholder="Daily-wage workers, families" className={input} /></Field>
              <Field label="Cover photo" hint="optional"><PhotoPicker max={1} label="Add cover" /></Field>
            </CampaignForm>
          </Gate>
        </div>
      </Container>
    </>
  );
}
