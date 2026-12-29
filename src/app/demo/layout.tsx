import Link from "next/link";
import NavLinks from "@/components/NavLinks";

export const metadata = { title: "Sample shop · First Light" };

export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-subtle px-4 py-3 text-sm">
        <p>
          <strong>Marigold Studio is a sample shop.</strong> The people, orders, competitors and numbers are made up.
        </p>
        <Link href="/signup" className="btn py-1">
          Use my own data
        </Link>
      </div>
      <nav aria-label="Sample shop" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-line pb-3 text-sm">
        <NavLinks base="/demo" />
        <Link href="/demo/start">Set up</Link>
      </nav>
      {children}
    </div>
  );
}
