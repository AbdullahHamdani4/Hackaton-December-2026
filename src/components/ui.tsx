import type { ReactNode } from "react";

/** App-page heading: product typography (sans), not the editorial serif. */
export function PageHead({ eyebrow, title, children, aside }: { eyebrow: string; title: ReactNode; children?: ReactNode; aside?: ReactNode }) {
  return (
    <section>
      <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-5 pb-8 pt-12 md:flex-row md:items-end md:justify-between md:px-8 md:pt-16">
        <div>
          <p className="text-[13px] font-medium text-chili">{eyebrow}</p>
          <h1 className="mt-3 max-w-3xl text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[56px] [&_em]:font-normal [&_em]:not-italic [&_em]:text-muted">
            {title}
          </h1>
          {children && <div className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">{children}</div>}
        </div>
        {aside}
      </div>
    </section>
  );
}

const tones = {
  line: "bg-canvas-2 text-ink-2",
  chili: "bg-chili-soft text-chili-ink",
  leaf: "bg-leaf-soft text-leaf",
  saffron: "bg-saffron-soft text-[#7a5310]",
  ink: "bg-ink text-white",
} as const;

export function Tag({ children, tone = "line" }: { children: ReactNode; tone?: keyof typeof tones }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1240px] px-5 md:px-8 ${className}`}>{children}</div>;
}

export function Progress({ value, tone = "saffron" }: { value: number; tone?: "saffron" | "leaf" | "ink" }) {
  const c = { saffron: "bg-saffron", leaf: "bg-leaf", ink: "bg-ink" }[tone];
  return (
    <div className="h-2 overflow-hidden rounded-full bg-canvas-2" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${c} transition-[width] duration-700`} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}
