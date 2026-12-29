const TONES = { good: "bg-[#d3f1e0] text-[#0e5a36]", bad: "bg-[#ffd9d2] text-[#97290f]", plain: "bg-[#eae3f7] text-[#4f3b85]" } as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`badge ${TONES[tone]}`}>{children}</span>;
}

export default function Stat({ label, value, note, badge }: { label: string; value: string; note?: string; badge?: { text: string; tone: Tone } }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="text-sm">{label}</p>
        {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
      </div>
      <p className="mt-2.5 text-2xl font-medium tracking-tight sm:text-[2rem] sm:leading-tight">{value}</p>
      {note && <p className="mt-1 text-[0.8125rem] text-muted">{note}</p>}
    </div>
  );
}
