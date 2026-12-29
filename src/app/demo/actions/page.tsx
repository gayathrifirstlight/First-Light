import BriefView from "@/components/shop/BriefView";
import { visitSample } from "@/lib/demo/visit";

import { setActionStatus } from "../changes";

export default async function DemoActionsPage() {
  const { week } = await visitSample();
  return (
    <div className="space-y-6">
      <h1 className="page-title">This week</h1>
      <BriefView brief={week.content} statuses={week.action_status} onStatus={setActionStatus} />
    </div>
  );
}
