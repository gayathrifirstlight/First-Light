import Link from "next/link";
import type { SetupStep } from "@/lib/shop/growth";

export default function SetupList({ steps, base = "" }: { steps: SetupStep[]; base?: "" | "/demo" }) {
  return (
    <ol className="card divide-y divide-line p-0 sm:p-0">
      {steps.map((s, i) => (
        <li key={s.title} className="flex items-start gap-4 px-5 py-4">
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? "bg-[#d3f1e0] text-[#0e5a36]" : "bg-white"}`}
          >
            {s.done ? <span aria-label="Done">✓</span> : i + 1}
          </span>
          <div className="text-sm">
            <p className="font-medium">{!s.done ? <Link href={`${base}${s.href}`} className="text-brand underline">{s.title}</Link> : s.title}</p>
            <p className="text-muted">{s.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function TemplateLink() {
  return (
    <p className="text-sm">
      No sheet yet?{" "}
      <a href="/first-light-orders-template.csv" download className="text-brand underline">
        Download the order template
      </a>{" "}
      and open it in Google Sheets or Excel. Delete the example row before you add your own.
    </p>
  );
}
