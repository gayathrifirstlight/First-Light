import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { briefFromRules } from "../shop/brief";
import { todayInIndia } from "../shop/dates";
import { applyEdits, EDITS_COOKIE, readEdits } from "./edits";
import { sampleShop } from "./sampleShop";

/** The sample shop with this visitor's own changes on top. Worked out once per page load. */
export const visitSample = cache(async () => {
  const today = todayInIndia();
  const edits = readEdits((await cookies()).get(EDITS_COOKIE)?.value, today);
  const shop = applyEdits(sampleShop(today), edits);
  return { today, shop, edits, week: { source: "rules", content: briefFromRules(shop, today), action_status: edits.actions } };
});
