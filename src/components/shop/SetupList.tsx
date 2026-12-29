import Link from "next/link";
import type { SetupStep } from "@/lib/shop/growth";

export default function SetupList({ steps, links = true }: { steps: SetupStep[]; links?: boolean }) {
  return (
    <ol className="card divide-y divide-line p-0">
      {steps.map((s, i) => (
        <li key={s.title} className="flex items-start gap-3 px-4 py-3">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? "bg-green-100 text-green-900" : "bg-subtle"}`}
          >
            {s.done ? <span aria-label="Done">✓</span> : i + 1}
          </span>
          <div className="text-sm">
            <p className="font-medium">{links && !s.done ? <Link href={s.href} className="text-brand underline">{s.title}</Link> : s.title}</p>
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
