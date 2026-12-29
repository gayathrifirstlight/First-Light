import ImportWizard from "@/app/(app)/import/ImportWizard";
import { SHEET_FILE, sampleSheet } from "@/lib/demo/sampleSheet";
import { visitSample } from "@/lib/demo/visit";
import { importSheet } from "../changes";

export default async function DemoImportPage() {
  const { today } = await visitSample();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Bring in an order sheet</h1>
        <p className="text-muted">See how First Light tidies up a messy sheet and asks about anything it isn&apos;t sure of.</p>
      </div>
      <ImportWizard sample={{ fileName: SHEET_FILE, preview: sampleSheet(today), save: importSheet }} />
    </div>
  );
}
