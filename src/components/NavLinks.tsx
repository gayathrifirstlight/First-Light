import Link from "next/link";

const PAGES = [
  ["/today", "Today"],
  ["/actions", "This week"],
  ["/monthly", "Monthly brief"],
  ["/enquiries", "Enquiries"],
  ["/prices", "Prices"],
  ["/market", "Market"],
  ["/growth", "Growth"],
  ["/ask", "Ask"],
  ["/orders", "Orders"],
] as const;

/** The same pages for a real shop and the sample shop. */
export default function NavLinks({ base }: { base: "" | "/demo" }) {
  return (
    <>
      <Link href={base || "/dashboard"}>Overview</Link>
      {PAGES.map(([path, name]) => (
        <Link key={path} href={`${base}${path}`}>
          {name}
        </Link>
      ))}
    </>
  );
}
