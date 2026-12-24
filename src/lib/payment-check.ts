import "server-only";
import { GoogleGenAI, Type } from "@google/genai";
import type { PaymentSubmission } from "./store";
import { GEMINI_MODEL } from "./catering";

// AI ASSISTS the admin by reading the screenshot. It never approves anything
// and cannot reliably detect edited images — the admin decides.
export async function checkScreenshot(
  bytes: Buffer,
  mime: string,
  expectedAmount: number,
  reference: string,
): Promise<PaymentSubmission["aiCheck"]> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { verdict: "unreadable", notes: "AI check unavailable (not configured)." };
  try {
    const ai = new GoogleGenAI({ apiKey: key });
    const res = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: mime, data: bytes.toString("base64") } },
            { text: "This should be a Pakistani bank / wallet payment confirmation screenshot. Extract what is visible. Use null for anything not visible. Do not guess." },
          ],
        },
      ],
      config: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isPaymentReceipt: { type: Type.BOOLEAN },
            amount: { type: Type.NUMBER, nullable: true },
            transactionId: { type: Type.STRING, nullable: true },
            date: { type: Type.STRING, nullable: true },
            recipient: { type: Type.STRING, nullable: true },
            status: { type: Type.STRING, nullable: true },
          },
          required: ["isPaymentReceipt", "amount", "transactionId", "date", "recipient", "status"],
        },
      },
    });
    const x = JSON.parse(res.text ?? "{}") as {
      isPaymentReceipt: boolean;
      amount: number | null;
      transactionId: string | null;
      date: string | null;
      recipient: string | null;
      status: string | null;
    };
    const extracted = {
      amount: x.amount != null ? String(x.amount) : null,
      transactionId: x.transactionId,
      date: x.date,
      recipient: x.recipient,
      status: x.status,
    };
    if (!x.isPaymentReceipt) return { verdict: "mismatch", notes: "Doesn't look like a payment receipt.", extracted };
    const issues: string[] = [];
    if (x.amount == null) issues.push("amount not visible");
    else if (Math.abs(x.amount - expectedAmount) > 1) issues.push(`amount Rs ${x.amount} ≠ expected Rs ${expectedAmount}`);
    if (x.transactionId && reference && !x.transactionId.replace(/\s/g, "").includes(reference.replace(/\s/g, "")))
      issues.push("reference ID differs from the one entered");
    return issues.length
      ? { verdict: "mismatch", notes: issues.join("; "), extracted }
      : { verdict: "consistent", notes: "Amount and reference look consistent. Still verify in the bank statement.", extracted };
  } catch (e) {
    console.error("screenshot check failed", e);
    return { verdict: "unreadable", notes: "AI couldn't read the image." };
  }
}
