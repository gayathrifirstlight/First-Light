import { stockLeft } from "@/lib/shop/prices";
import type { Product, Shop } from "@/lib/shop/types";

export type PriceActions = {
  saveProduct: (id: string | null, formData: FormData) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addCompetitor: (productId: string, formData: FormData) => Promise<void>;
  deleteCompetitor: (id: string) => Promise<void>;
};

/** Competitor prices, costs and stock for one product. */
export function ProductControls({ shop, product: p, today, actions }: { shop: Shop; product: Product; today: string; actions: PriceActions }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-3 text-sm">
      <details>
        <summary className="cursor-pointer text-brand">Competitor prices</summary>
        <ul className="mt-2 space-y-1">
          {p.competitors.map((c) => (
            <li key={c.id}>
              <form action={actions.deleteCompetitor.bind(null, c.id)} className="flex gap-3">
                <span>
                  {c.competitor}, ₹{c.price}, checked {c.checked_on}
                  {c.claim && `, "${c.claim}"`}
                </span>
                <button className="text-muted underline">Remove</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={actions.addCompetitor.bind(null, p.id)} className="mt-2 flex flex-wrap items-end gap-2">
          <label>
            Who
            <input name="competitor" required maxLength={100} className="input w-36" />
          </label>
          <label>
            Price (₹)
            <input name="price" type="number" required min={1} step="any" className="input w-24" />
          </label>
          <label>
            What they say (optional)
            <input name="claim" maxLength={100} placeholder="e.g. Free shipping" className="input w-44" />
          </label>
          <label>
            Checked on
            <input name="checked_on" type="date" required max={today} defaultValue={today} className="input" />
          </label>
          <button className="btn-secondary">Add</button>
        </form>
      </details>
      <details>
        <summary className="cursor-pointer text-brand">Edit price, costs and stock</summary>
        <ProductForm key={JSON.stringify(p)} product={p} left={stockLeft(shop, p)} save={actions.saveProduct} />
        <form action={actions.deleteProduct.bind(null, p.id)} className="mt-3">
          <button className="text-red-700 underline">Remove this product and its competitor prices</button>
        </form>
      </details>
    </div>
  );
}

export function ProductForm({ product: p, left = null, save }: { product?: Product; left?: number | null; save: PriceActions["saveProduct"] }) {
  const field = (name: string, label: string, value: number | null | undefined, step = "any") => (
    <label className="block text-sm">
      {label}
      <input name={name} type="number" min={0} step={step} defaultValue={value ?? ""} className="input" />
    </label>
  );
  return (
    <form action={save.bind(null, p?.id ?? null)} className="mt-3 space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="block text-sm">
          Name
          <input name="name" required maxLength={100} defaultValue={p?.name} className="input" />
        </label>
        {field("price", "Your price (₹)", p?.price)}
        {field("making_cost", "Making or buying it (₹)", p?.making_cost)}
        {field("packaging_cost", "Packaging (₹)", p?.packaging_cost)}
        {field("shipping_cost", "Shipping you pay (₹)", p?.shipping_cost)}
        {field("other_cost", "Time, content, ads (₹)", p?.other_cost)}
        {field("stock", "In stock now", left, "1")}
      </div>
      <p className="text-xs text-muted">
        Costs are for one piece. Stock is optional: First Light takes off orders dated after today, if the product name matches your orders.
      </p>
      <button className="btn">Save product</button>
    </form>
  );
}
