import { rupees } from "@/lib/format";
import type { Action } from "@/lib/shop/brief";

/** The money involved in a suggestion. */
export default function Stake({ stake }: { stake: Action["stake"] }) {
  if (!stake || stake.amount <= 0) return null;
  return (
    <p className="rounded-3xl bg-white/92 px-5 py-3 text-center text-[0.8125rem] leading-snug shadow-lg shadow-[#7c4d6a]/15">
      <strong className="block text-3xl font-medium tracking-tight">{rupees(stake.amount)}</strong> {stake.label}
    </p>
  );
}
