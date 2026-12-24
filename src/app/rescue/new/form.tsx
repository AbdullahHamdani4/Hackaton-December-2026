"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { shrinkImage } from "@/lib/shrink-image";
import { createListingAction } from "../actions";

const input = "w-full rounded-[12px] border border-line bg-surface px-3 py-2.5 text-[14px] outline-none focus:border-ink placeholder:text-muted";
const units = ["servings", "pcs", "loaves", "kg", "boxes", "trays", "packets"];

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-chili px-6 py-3 text-[15px] font-medium text-white hover:bg-chili-ink disabled:opacity-60">
      {pending && <Loader2 className="size-4 animate-spin" />} Post listing
    </button>
  );
}

export function NewListingForm({ area, address, phone }: { area: string; address: string; phone: string }) {
  const [state, run] = useActionState(createListingAction, null);
  const [rows, setRows] = useState([0]);
  const [photo, setPhoto] = useState("");
  const [photoMsg, setPhotoMsg] = useState("");

  return (
    <form action={run} className="space-y-6 rounded-[20px] bg-surface p-6 shadow-card">
      <section>
        <h2 className="text-[17px] font-semibold">What do you usually have left?</h2>
        <p className="text-[13px] text-muted">One line per item, with an estimated quantity.</p>
        <div className="mt-3 space-y-2">
          {rows.map((r, i) => (
            <div key={r} className="grid grid-cols-[1fr_90px_110px_36px] gap-2">
              <input name="itemName" placeholder={i === 0 ? "e.g. Bread loaves" : "Item"} className={input} maxLength={80} />
              <input name="itemQty" type="number" min={1} placeholder="~40" className={`${input} num`} />
              <select name="itemUnit" className={input} defaultValue={units[0]}>
                {units.map((u) => <option key={u}>{u}</option>)}
              </select>
              <button type="button" aria-label="Remove item" disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x !== r))} className="grid place-items-center rounded-full text-muted hover:text-chili disabled:opacity-30">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setRows([...rows, Math.max(...rows) + 1])} className="mt-2 inline-flex items-center gap-1 text-[14px] text-chili">
          <Plus className="size-4" /> Add item
        </button>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <label className="text-[13px] font-medium">Ready from<input name="readyFrom" type="time" defaultValue="22:00" className={`${input} mt-1`} /></label>
        <label className="text-[13px] font-medium">Collect by (deadline)<input name="collectBy" type="time" defaultValue="23:30" className={`${input} mt-1`} /></label>
        <label className="text-[13px] font-medium">Area<input name="area" defaultValue={area} placeholder="e.g. Clifton" className={`${input} mt-1`} /></label>
        <label className="text-[13px] font-medium">Pickup phone<input name="phone" defaultValue={phone} className={`${input} mt-1`} /></label>
        <label className="text-[13px] font-medium md:col-span-2">Pickup address (shown only to the accepted NGO)<input name="address" defaultValue={address} className={`${input} mt-1`} /></label>
        <label className="text-[13px] font-medium">Storage
          <select name="storage" className={`${input} mt-1`}>
            <option value="room">Room temperature</option>
            <option value="chilled">Keep chilled</option>
            <option value="hot">Hot-held</option>
          </select>
        </label>
        <label className="text-[13px] font-medium">Allergens<input name="allergens" placeholder="e.g. gluten, nuts, dairy" className={`${input} mt-1`} /></label>
        <label className="text-[13px] font-medium md:col-span-2">Notes<textarea name="notes" rows={2} placeholder="Bring containers, use back gate…" className={`${input} mt-1`} /></label>
      </section>

      <section className="flex flex-wrap items-center gap-6">
        <label className="text-[13px] font-medium">Photo (optional)
          <input
            type="file"
            accept="image/*"
            className="mt-1 block text-[13px]"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const d = await shrinkImage(f);
              if (d.length > 700_000) { setPhoto(""); setPhotoMsg("Photo is too large, try another."); }
              else { setPhoto(d); setPhotoMsg(""); }
            }}
          />
          {photoMsg && <span className="text-chili-ink">{photoMsg}</span>}
        </label>
        <input type="hidden" name="photo" value={photo} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo} alt="Preview" className="h-16 w-16 rounded-[12px] object-cover" />}
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" name="repeatDaily" className="size-4 accent-[var(--color-chili)]" />
          Repeat daily (we usually have this much every night)
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <Submit />
        {state && !state.ok && <p className="text-[14px] text-chili-ink">{state.message}</p>}
      </div>
    </form>
  );
}
