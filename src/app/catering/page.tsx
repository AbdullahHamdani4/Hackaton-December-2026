import { Container, PageHead } from "@/components/ui";
import { CateringAgent } from "./agent";

export const metadata = { title: "Catering agent — FOODGRID" };

export default function CateringPage() {
  return (
    <>
      <PageHead eyebrow="AI catering agent" title={<>Describe the event. <em>We&apos;ll do the legwork.</em></>}>
        Gemini reads your request and turns it into a brief. FOODGRID then ranks kitchens using its own
        data — prices, reviews, capacity, area and menu — and tells you what it couldn&apos;t confirm.
      </PageHead>
      <Container>
        <CateringAgent />
      </Container>
    </>
  );
}
