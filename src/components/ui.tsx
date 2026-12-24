import type { ReactNode } from "react";

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-14 md:px-8 md:pt-20">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-4 text-5xl md:text-7xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">{children}</div>}
      </div>
    </section>
  );
}

export function Tag({ children, tone = "line" }: { children: ReactNode; tone?: "line" | "chili" | "leaf" | "saffron" | "ink" }) {
  const tones = {
    line: "border-line-strong text-ink-2",
    chili: "border-chili text-chili",
    leaf: "border-leaf text-leaf",
    saffron: "border-saffron bg-saffron/20 text-ink",
    ink: "border-ink bg-ink text-paper",
  } as const;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1240px] px-5 md:px-8 ${className}`}>{children}</div>;
}
