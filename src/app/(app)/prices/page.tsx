import PriceCalculator from "@/components/shop/PriceCalculator";
import { ProductControls, ProductForm } from "@/components/shop/PriceForms";
import PricesView from "@/components/shop/PricesView";
import { isDemoAccount } from "@/lib/demo/account";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";
import { addCompetitor, deleteCompetitor, deleteProduct, saveProduct } from "./actions";

export const metadata = { title: "Prices · First Light" };

const actions = { saveProduct, deleteProduct, addCompetitor, deleteCompetitor };
const ERRORS: Record<string, string> = {
  name: "You already have a product with that name.",
  save: "That couldn't be saved. Please check it and try again.",
};

export default async function PricesPage({ searchParams }: PageProps<"/prices">) {
  const { supabase, user } = await requireUser();
  const [shop, { error }] = await Promise.all([loadShop(supabase, user), searchParams]);
  const today = todayInIndia();
  const demo = isDemoAccount(user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Prices</h1>
        <p className="text-muted">Your price against others, and what each sale leaves you.</p>
      </div>
      {typeof error === "string" && <p role="alert" className="text-sm text-red-700">{ERRORS[error] ?? ERRORS.save}</p>}
      <PriceCalculator />
      {demo ? (
        <p className="text-sm text-muted">The demo login is shared, so you can look around but not change products.</p>
      ) : (
        <details className="card" open={shop.products.length === 0}>
          <summary className="cursor-pointer font-medium">Add a product</summary>
          <ProductForm save={saveProduct} />
        </details>
      )}
      <PricesView shop={shop} today={today} edit={demo ? undefined : (p) => <ProductControls shop={shop} product={p} today={today} actions={actions} />} />
    </div>
  );
}
