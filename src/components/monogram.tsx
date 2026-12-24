import type { BusinessType } from "@/lib/businesses";

// Typographic avatar for kitchens without verified photography.
const palette: Record<BusinessType, string> = {
  restaurant: "bg-[#2b2520] text-[#f5d9a8]",
  bakery: "bg-[#f3dcc0] text-[#7a4a1d]",
  caterer: "bg-[#21402b] text-[#e6efd9]",
  home_chef: "bg-[#f6d6cb] text-[#8f2a12]",
};

export function Monogram({ name, type, size = "md", ring = false }: { name: string; type: BusinessType; size?: "sm" | "md" | "lg"; ring?: boolean }) {
  const letters = name
    .replace(/[^a-zA-Z ]/g, "")
    .split(/\s+/)
    .filter((w) => !/^(the|and|of|restaurant)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  const s = { sm: "size-9 text-[12px] rounded-full", md: "size-12 text-[15px] rounded-2xl", lg: "size-20 text-[26px] rounded-[22px]" }[size];
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center font-semibold tracking-tight ${s} ${palette[type]} ${ring ? "ring-2 ring-surface" : ""}`}>
      {letters || "•"}
    </span>
  );
}
