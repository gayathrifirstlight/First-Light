import Link from "next/link";

export const metadata = { title: "Sample shop · First Light" };

export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-subtle px-4 py-3 text-sm">
        <p>
          <strong>Marigold Studio is a sample shop.</strong> The people, orders and numbers are made up.
        </p>
        <Link href="/signup" className="btn py-1">
          Use my own data
        </Link>
      </div>
      <nav aria-label="Sample shop" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-line pb-3 text-sm">
        <Link href="/demo">Overview</Link>
        <Link href="/demo/today">Today</Link>
        <Link href="/demo/actions">This week</Link>
        <Link href="/demo/enquiries">Enquiries</Link>
        <Link href="/demo/prices">Prices</Link>
        <Link href="/demo/ask">Ask</Link>
        <Link href="/demo/orders">Orders</Link>
      </nav>
      {children}
    </div>
  );
}
