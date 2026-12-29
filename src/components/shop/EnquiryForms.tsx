import { ENQUIRY_CHANNELS, LOST_REASONS } from "@/lib/shop/constants";
import { demand } from "@/lib/shop/enquiries";
import type { Enquiry, Shop } from "@/lib/shop/types";

type Change = (id: string, formData: FormData) => Promise<void>;

export function EnquiryForm({ shop, today, action }: { shop: Shop; today: string; action: (formData: FormData) => Promise<void> }) {
  const products = [...new Set([...shop.products.map((p) => p.name), ...demand(shop.enquiries).map((d) => d.product)])].slice(0, 50);
  return (
    <form action={action} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
      <label className="block text-sm">
        Date
        <input type="date" name="enquiry_date" required max={today} defaultValue={today} className="input" />
      </label>
      <label className="block text-sm">
        Who asked?
        <input name="customer_name" maxLength={100} placeholder="Name or handle" className="input" />
      </label>
      <label className="block text-sm">
        About what?
        <input name="product" maxLength={100} list="products" className="input" />
      </label>
      <label className="block text-sm">
        Where from?
        <select name="channel" className="input">
          {ENQUIRY_CHANNELS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <button className="btn">Add enquiry</button>
      <datalist id="products">
        {products.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
    </form>
  );
}

/** The reasons offered while typing why someone didn't buy. */
export function LostReasons() {
  return (
    <datalist id="reasons">
      {LOST_REASONS.map((r) => (
        <option key={r} value={r} />
      ))}
    </datalist>
  );
}

/** What happened with one enquiry, and removing it. */
export function EnquiryControls({ enquiry: e, update, remove }: { enquiry: Enquiry; update: Change; remove: (id: string) => Promise<void> }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* The key makes the form show the saved values again after each change. */}
      <form key={`${e.status}-${e.lost_reason}`} action={update.bind(null, e.id)} className="flex flex-wrap items-center gap-2">
        <select name="status" defaultValue={e.status} aria-label="What happened" className="input mt-0 w-auto">
          <option value="open">Still open</option>
          <option value="ordered">Ordered</option>
          <option value="lost">Didn&apos;t buy</option>
        </select>
        <input
          name="lost_reason"
          list="reasons"
          maxLength={100}
          defaultValue={e.lost_reason ?? ""}
          placeholder="Why not?"
          aria-label="Why they didn't buy"
          className="input mt-0 w-36"
        />
        <button className="btn-secondary">Save</button>
      </form>
      <form action={remove.bind(null, e.id)}>
        <button className="text-muted underline">Remove</button>
      </form>
    </div>
  );
}
