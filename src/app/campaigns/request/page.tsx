import { currentAccount } from "@/lib/auth";
import { businesses, getBusiness, typeLabel } from "@/lib/businesses";
import { Container, PageHead } from "@/components/ui";
import { Gate } from "@/components/gate";
import { CampaignForm, Field, input } from "@/components/campaign-forms";
import { requestFeedAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function RequestFeed({ searchParams }: PageProps<"/campaigns/request">) {
  const sp = await searchParams;
  const slug = typeof sp.business === "string" ? sp.business : "";
  const chosen = getBusiness(slug);
  const me = await currentAccount();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHead eyebrow="Feed people for me" title={<>Ask a kitchen <em>to feed people for you.</em></>}>
        Pick a restaurant or home chef, say how many people, where and your budget. They reply with a price. You pay by bank transfer,
        they cook and serve, and you get the video.
      </PageHead>
      <Container className="pb-16">
        <div className="max-w-2xl rounded-[24px] bg-surface p-6 shadow-card md:p-8">
          <Gate id={`feed-request-${slug}`} signedIn={!!me}>
            <CampaignForm action={requestFeedAction} submit="Send request" done="Track your request">
              <Field label="Restaurant or home chef">
                <select name="business" required defaultValue={chosen?.slug ?? ""} className={input}>
                  <option value="" disabled>Choose one…</option>
                  {businesses.map((b) => (
                    <option key={b.slug} value={b.slug}>{b.name} — {typeLabel[b.type]}, {b.area}</option>
                  ))}
                </select>
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="How many people?"><input name="people" type="number" required min={1} placeholder="10" className={input} /></Field>
                <Field label="Budget" hint="Rs, optional"><input name="budget" type="number" min={0} placeholder="3000" className={input} /></Field>
                <Field label="Where?"><input name="area" required placeholder="Near Saddar" defaultValue={chosen?.area ?? ""} className={input} /></Field>
                <Field label="When?"><input name="date" type="date" required min={today} className={input} /></Field>
              </div>
              <Field label="Menu" hint="optional"><input name="menu" placeholder="Daal chawal, or chef's choice" className={input} /></Field>
              <Field label="Who is it for?" hint="optional"><input name="forWhom" placeholder="Labourers outside the market" className={input} /></Field>
              <Field label="Message" hint="optional"><textarea name="note" rows={3} placeholder="In my mother's name, please share a short video" className={input} /></Field>
            </CampaignForm>
          </Gate>
        </div>
      </Container>
    </>
  );
}
