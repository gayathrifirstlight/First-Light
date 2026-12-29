import { rupees } from "@/lib/format";
import type { Action } from "@/lib/shop/brief";

/** The money involved in a suggestion. */
export default function Stake({ stake }: { stake: Action["stake"] }) {
  if (!stake || stake.amount <= 0) return null;
  return (
    <p className="text-sm">
      <strong className="text-base">{rupees(stake.amount)}</strong> <span className="text-muted">{stake.label}</span>
    </p>
  );
}
