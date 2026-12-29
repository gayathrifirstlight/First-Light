import PriceCalculator from "@/components/shop/PriceCalculator";
import { ProductControls, ProductForm } from "@/components/shop/PriceForms";
import PricesView from "@/components/shop/PricesView";
import { sampleError } from "@/lib/demo/errors";
import { visitSample } from "@/lib/demo/visit";
import { addCompetitor, deleteCompetitor, deleteProduct, saveProduct } from "../changes";

const actions = { saveProduct, deleteProduct, addCompetitor, deleteCompetitor };

export default async function DemoPricesPage({ searchParams }: PageProps<"/demo/prices">) {
  const [{ today, shop }, { error }] = await Promise.all([visitSample(), searchParams]);
  const problem = sampleError(error);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Prices</h1>
        <p className="text-muted">Your price against others, and what each sale leaves you.</p>
      </div>
      {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
      <PriceCalculator />
      <details className="card">
        <summary className="cursor-pointer font-medium">Add a product</summary>
        <ProductForm save={saveProduct} />
      </details>
      <PricesView shop={shop} today={today} edit={(p) => <ProductControls shop={shop} product={p} today={today} actions={actions} />} />
    </div>
  );
}
