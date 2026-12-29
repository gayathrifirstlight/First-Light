import Link from "next/link";

export default function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-xl font-medium tracking-tight whitespace-nowrap">
      <span aria-hidden className="orb size-9 lg:size-10" />
      First Light
    </Link>
  );
}
