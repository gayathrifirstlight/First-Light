"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Icon, { type IconName } from "./Icon";

type Base = "" | "/demo";
type Item = { path: string; name: string; icon: IconName; also?: string[] };

// The daily update and the weekly list open from Today, so they light up the same item.
const DAILY: Item[] = [
  { path: "/dashboard", name: "Today", icon: "home", also: ["/today", "/actions"] },
  { path: "/orders", name: "Orders", icon: "orders", also: ["/import", "/sheets"] },
  { path: "/enquiries", name: "Enquiries", icon: "enquiries" },
];
const GROW: Item[] = [
  { path: "/prices", name: "Prices", icon: "prices" },
  { path: "/market", name: "Market", icon: "market" },
  { path: "/growth", name: "Growth", icon: "growth" },
  { path: "/monthly", name: "Monthly brief", icon: "brief" },
];
const OTHER: Record<Base, Item> = {
  "": { path: "/settings", name: "Settings", icon: "settings" },
  "/demo": { path: "/start", name: "Set up", icon: "list" },
};

const hrefOf = (item: Item, base: Base) => (base && item.path === "/dashboard" ? base : `${base}${item.path}`);

function useIsOn(base: Base) {
  const path = usePathname();
  return (item: Item) => path === hrefOf(item, base) || (item.also ?? []).some((a) => path === `${base}${a}`);
}

/** The menu down the side, on computers. `children` goes at the bottom. */
export function SideMenu({ base, children }: { base: Base; children?: React.ReactNode }) {
  const isOn = useIsOn(base);
  const link = (item: Item) => (
    <Link
      key={item.path}
      href={hrefOf(item, base)}
      aria-current={isOn(item) ? "page" : undefined}
      className={`flex items-center gap-3 rounded-full px-4 py-2.5 transition-colors ${isOn(item) ? "bg-white font-semibold shadow-lg shadow-[#7c4d6a]/15 [&>svg]:text-brand" : "hover:bg-white/50"}`}
    >
      <Icon name={item.icon} />
      {item.name}
    </Link>
  );
  return (
    <nav aria-label="Main" className="space-y-1 text-[0.9375rem]">
      <p className="px-4 pt-4 pb-1.5 text-sm text-muted">Every day</p>
      {DAILY.map(link)}
      <p className="px-4 pt-5 pb-1.5 text-sm text-muted">Grow</p>
      {GROW.map(link)}
      <div className="space-y-1 pt-5">
        {link(OTHER[base])}
        {children}
      </div>
    </nav>
  );
}

/** The bar along the bottom, on phones and tablets. `children` goes at the end of More. */
export function Dock({ base, children }: { base: Base; children?: React.ReactNode }) {
  const isOn = useIsOn(base);
  const path = usePathname();
  const more = useRef<HTMLDetailsElement>(null);
  const extra = [...GROW, OTHER[base]];

  useEffect(() => {
    if (more.current) more.current.open = false; // a new page has opened
  }, [path]);

  const tab = (item: Item) => (
    <Link
      key={item.path}
      href={hrefOf(item, base)}
      aria-current={isOn(item) ? "page" : undefined}
      className={`grid min-w-16 justify-items-center gap-0.5 rounded-2xl py-1.5 ${isOn(item) ? "text-brand" : ""}`}
    >
      <Icon name={item.icon} />
      {item.name}
    </Link>
  );
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md items-center justify-between rounded-full bg-white px-3 py-1.5 text-xs font-medium shadow-2xl shadow-[#6a3555]/30 lg:hidden"
    >
      {DAILY.slice(0, 2).map(tab)}
      <Link href={`${base}/ask`} aria-label="Ask First Light" aria-current={path === `${base}/ask` ? "page" : undefined} className="orb size-13" />
      {tab(DAILY[2])}
      <details ref={more} className="group">
        <summary
          className={`grid min-w-16 cursor-pointer list-none justify-items-center gap-0.5 rounded-2xl py-1.5 [&::-webkit-details-marker]:hidden ${extra.some(isOn) ? "text-brand" : ""}`}
        >
          <Icon name="menu" />
          More
        </summary>
        <div className="absolute right-0 bottom-[calc(100%+0.625rem)] w-56 space-y-0.5 rounded-[1.75rem] bg-white p-3 text-[0.9375rem] font-normal shadow-2xl shadow-[#6a3555]/30">
          {extra.map((item) => (
            <Link
              key={item.path}
              href={hrefOf(item, base)}
              aria-current={isOn(item) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 ${isOn(item) ? "bg-[#f7e9e6] font-semibold" : ""}`}
            >
              <Icon name={item.icon} />
              {item.name}
            </Link>
          ))}
          {children}
        </div>
      </details>
    </nav>
  );
}
