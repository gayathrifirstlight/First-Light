import { connection } from "next/server";
import MonthlyEditor from "@/components/shop/MonthlyEditor";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";
import { draftFromRules, lastMonth, monthlyFacts, monthName } from "@/lib/shop/monthly";

export default async function DemoMonthlyPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  const facts = monthlyFacts(sampleShop(today), today);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Monthly brief: {monthName(lastMonth(today).from)}</h1>
        <p className="text-muted">
          What happened, why it matters and what to do. This is a sample brief written by simple rules. With your own account, Claude words it.
          Try changing a number to see the check work.
        </p>
      </div>
      <MonthlyEditor text={draftFromRules(facts)} facts={facts} approved={false} approveLabel="Approve" />
    </div>
  );
}
