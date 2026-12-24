"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";
import { Gate } from "./gate";
import { startChatAction } from "@/app/chat/actions";

const chips = ["feed 10 people", "feed 25 people", "feed 50 people", "budget Rs 10,000", "budget Rs 25,000", "this Saturday", "send me a video"];

export function ContactBusiness({ slug, name, signedIn }: { slug: string; name: string; signedIn: boolean }) {
  const [st, act, pending] = useActionState(startChatAction, null);
  const router = useRouter();
  const ta = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (st?.ok && st.threadId) router.push(`/chat/${encodeURIComponent(st.threadId)}`);
  }, [st, router]);

  const add = (c: string) => {
    const el = ta.current;
    if (!el) return;
    const cur = el.value.trim().replace(/[.,]+$/, "");
    el.value = cur ? `${cur}, ${c}` : `Hi, I want you to ${c}`;
    el.focus();
  };

  return (
    <Gate id={`contact-${slug}`} signedIn={signedIn}>
      <form action={act} className="rounded-[20px] border border-line bg-surface p-5 shadow-card">
        <div className="flex items-center gap-2">
          <MessageCircle className="size-4 text-chili" />
          <h3 className="text-[16px] font-semibold">Message {name}</h3>
        </div>
        <input type="hidden" name="slug" value={slug} />
        <textarea ref={ta} name="text" rows={3} maxLength={2000} placeholder="Hi, I want to feed … people near … Budget Rs …"
          className="mt-3 w-full resize-none rounded-[14px] border border-line bg-canvas px-4 py-3 text-[14px] outline-none focus:border-ink" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => add(c)} className="rounded-full border border-line px-3 py-1 text-[12px] text-ink-2 hover:bg-canvas">+ {c}</button>
          ))}
        </div>
        {st && !st.ok && <p className="mt-2 text-[13px] text-chili">{st.message}</p>}
        <button disabled={pending} className="mt-4 inline-flex items-center gap-2 rounded-full bg-chili px-5 py-2.5 text-[14px] font-medium text-white hover:bg-chili-ink disabled:opacity-60">
          {pending && <Loader2 className="size-4 animate-spin" />} Send message
        </button>
      </form>
    </Gate>
  );
}
