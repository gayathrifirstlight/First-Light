import Link from "next/link";
import type { ReactNode } from "react";
import { rupees } from "@/lib/format";
import { daysBetween, shortDate } from "@/lib/shop/dates";
import { DEMAND_DAYS, gaps, recentDemand, tracker } from "@/lib/shop/market";
import { competitorMoves, festivalPeaks, ownProducts, rangesWithYours, type MarketReport, type Range } from "@/lib/shop/marketReport";
import type { Shop } from "@/lib/shop/types";
import { ARTS, bandTitle, PictureBand } from "./Picture";
import { Badge, type Tone } from "./Stat";

const cell = "py-2 pr-3";
const DIRECTION: Record<string, [string, Tone]> = { rising: ["▲ Rising", "good"], steady: ["Steady", "plain"], fading: ["▼ Fading", "bad"] };
const KIND = { price: "Price", offer: "Offer", launch: "Launch" };
const VERDICT: Record<string, [string, Tone]> = { below: ["Below typical", "bad"], within: ["Typical", "plain"], above: ["Above typical", "good"] };

/**
 * The market outside first, then what the seller's own enquiries and price notes say.
 * Without a checked_on date the report is the sample shop's, and every part says so.
 */
export default function MarketView({
  shop,
  today,
  base,
  report,
  check,
}: {
  shop: Shop;
  today: string;
  base: "" | "/demo";
  report: MarketReport | null;
  /** The button that searches again. */
  check?: ReactNode;
}) {
  const wanted = recentDemand(shop, today).slice(0, 8);
  const most = wanted[0]?.asked ?? 1;
  const missing = gaps(shop, today).slice(0, 5);
  const rivals = tracker(shop).slice(0, 50);
  const moves = competitorMoves(shop, report);
  const ranges = report ? rangesWithYours(shop, today, report) : [];
  const liked = report?.reviews.filter((r) => r.liked) ?? [];
  const disliked = report?.reviews.filter((r) => !r.liked) ?? [];
  const sample = !!report && !report.checked_on;
  const from = (numbers: number[]) => <Sources report={report} numbers={numbers} />;

  return (
    <div className="space-y-6">
      <PictureBand art="mint">
        {report ? (
          <>
            <p className="text-sm">
              {sample ? <Badge tone="plain">Sample report</Badge> : `From the web, checked on ${shortDate(report.checked_on!)}`}
            </p>
            <h2 className={bandTitle}>{report.headline}</h2>
            <p className="max-w-xl text-sm">
              {sample
                ? "This market report is made up, to show what you'd get. It isn't real research. With your own shop, Claude searches the web for what you sell and links every finding to its page."
                : "Claude found this on public web pages, so check the link before you act on it. It can't see inside Instagram, Amazon or Google Trends."}
            </p>
          </>
        ) : (
          <>
            <h2 className={bandTitle}>See what&apos;s happening beyond your own shop</h2>
            <p className="max-w-xl text-sm">
              Claude searches the web for what you sell: trends, competitors, what buyers complain about and typical figures. Every finding links to
              its page.
            </p>
          </>
        )}
        {check}
      </PictureBand>

      {report && report.trends.length > 0 && (
        <section className="space-y-3">
          <Title sample={sample}>Trends in your category</Title>
          <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {report.trends.map((t, i) => {
              const yours = ownProducts(shop, t.products);
              return (
                <li key={t.name} className="card flex flex-col p-0 sm:p-0">
                  <div
                    className={`m-1.5 flex items-start justify-end rounded-[1.4rem] bg-cover bg-center p-3 ${t.direction === "fading" ? "h-16 opacity-60 grayscale-50" : "h-24"}`}
                    style={{ backgroundImage: `url(/art/${ARTS[i % ARTS.length]}.webp)` }}
                  >
                    <Badge tone={DIRECTION[t.direction][1]}>{DIRECTION[t.direction][0]}</Badge>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-5 pt-3 text-sm">
                    <h3 className="text-lg leading-snug font-medium">{t.name}</h3>
                    <p className="text-muted">{t.where}</p>
                    <p>{t.detail}</p>
                    <p className="mt-auto pt-2 font-medium">{yours.length ? `You sell: ${yours.join(", ")}` : "Not in your product list"}</p>
                    {from(t.sources)}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {moves.length > 0 && (
        <section className="space-y-3">
          <Title sample={sample}>What competitors are doing</Title>
          <ul className="card divide-y divide-line p-0 sm:p-0">
            {moves.map((m) => (
              <li key={m.competitor + m.what} className="grid gap-x-6 gap-y-2 px-5 py-4 text-sm sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{m.competitor}</span>
                    <Badge tone="plain">{KIND[m.kind]}</Badge>
                  </p>
                  <p>{m.what}</p>
                  {m.own ? <p className="text-xs text-muted">From your price notes</p> : from(m.sources)}
                </div>
                <div className="rounded-2xl bg-white/70 px-4 py-3">
                  <p className="text-xs text-muted">What this means for you</p>
                  <p>{m.means}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(liked.length > 0 || disliked.length > 0) && (
        <section className="space-y-3">
          <Title sample={sample}>What buyers say about your category</Title>
          <div className="grid gap-3.5 md:grid-cols-2">
            {([["They praise", liked], ["They complain about", disliked]] as const).map(
              ([title, list]) =>
                list.length > 0 && (
                  <div key={title} className="card">
                    <h3 className="font-semibold">{title}</h3>
                    <ul className="mt-1 divide-y divide-line text-sm">
                      {list.map((r) => (
                        <li key={r.theme} className="space-y-1 py-3">
                          <p className="font-medium">{r.theme}</p>
                          <p className="text-muted">{r.detail}</p>
                          <p>
                            <span className="text-brand">Try:</span> {r.idea}
                          </p>
                          {from(r.sources)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
            )}
          </div>
        </section>
      )}

      {ranges.length > 0 && (
        <section className="space-y-3">
          <Title sample={sample}>How you compare</Title>
          <div className="grid gap-3.5 md:grid-cols-3">
            {ranges.map((r) => (
              <div key={r.label} className="card space-y-1 text-sm">
                <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
                  <h3>{r.label}</h3>
                  {r.verdict && <Badge tone={VERDICT[r.verdict][1]}>{VERDICT[r.verdict][0]}</Badge>}
                </div>
                <p className="text-[2rem] leading-tight font-medium tracking-tight">{r.yours === null ? "—" : r.show(r.yours)}</p>
                <RangeLine range={r} />
                <p className="text-muted">
                  Typical: {r.show(r.low)} to {r.show(r.high)}
                </p>
                {from(r.sources)}
              </div>
            ))}
          </div>
          <p className="text-sm text-muted">Yours is from the last 30 days. Shops differ, so read the typical figures as a rough guide.</p>
        </section>
      )}

      <section className="space-y-3">
        <Title sample={sample}>Festivals coming up</Title>
        <ul className="grid gap-3.5 md:grid-cols-2">
          {festivalPeaks(today, report).map((f) => (
            <li key={f.date} className="card space-y-2 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="text-lg font-medium">{f.name}</h3>
                <span className="text-muted">
                  {shortDate(f.date)}, in {daysBetween(today, f.date)} days
                </span>
              </div>
              {f.past && (
                <p>
                  <span className="text-muted">Past years:</span> {f.past}
                </p>
              )}
              {f.sells && (
                <p>
                  <span className="text-muted">What sold:</span> {f.sells}
                </p>
              )}
              <p className="font-medium text-brand">{f.prepareBy <= today ? "Start preparing now" : `Start preparing by ${shortDate(f.prepareBy)}`}</p>
              {from(f.sources)}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">
          Some dates move by a day between states or with the moon. Preparing starts 45 days before, as a rule of thumb.{" "}
          <Link href={`${base}/growth`} className="text-brand underline">
            See the full plan
          </Link>
        </p>
      </section>

      <div className="pt-4">
        <h2 className="text-2xl font-medium tracking-tight">From your own shop</h2>
        <p className="text-sm text-muted">What your enquiries and price notes add to the picture.</p>
      </div>

      <div className="grid items-start gap-3.5 md:grid-cols-2">
        <section className="card">
          <h2 className="section-title">What people want</h2>
          <p className="mb-3 text-sm text-muted">From your enquiries in the last {DEMAND_DAYS} days.</p>
          {wanted.length === 0 ? (
            <p className="text-sm">
              Log enquiries with a product name on the <Link href={`${base}/enquiries`} className="text-brand underline">Enquiries page</Link>, and
              demand shows up here.
            </p>
          ) : (
            <ul className="space-y-3 text-sm">
              {wanted.map((d) => (
                <li key={d.product} title={`${d.asked} asked, ${d.ordered} ordered`}>
                  <div className="flex justify-between gap-3">
                    <span>{d.product}</span>
                    <span className="text-muted">
                      {d.asked} asked, {d.ordered} ordered
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 rounded-full bg-linear-to-r from-[#ffb98f] to-[#e2714f]" style={{ width: `${Math.max(3, (d.asked / most) * 100)}%` }} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="section-title">Gaps you could fill</h2>
          <p className="mb-3 text-sm text-muted">Asked for often, but not in your product list, or with few competitors noted.</p>
          {missing.length === 0 ? (
            <p className="text-sm">No clear gap yet. It needs a few enquiries for the same product.</p>
          ) : (
            <ul className="space-y-4 text-sm">
              {missing.map((g, i) => (
                <li key={g.product}>
                  <div className="picture flex h-32 items-end p-3" style={{ backgroundImage: `url(/art/${ARTS[(i + 2) % ARTS.length]}.webp)` }}>
                    <p className="rounded-2xl bg-white/92 px-4 py-2 text-base font-medium">
                      <span className="text-2xl tracking-tight">{g.asked}</span> asked for {g.product}
                    </p>
                  </div>
                  <p className="mt-2 text-muted">
                    {g.listed
                        ? `You've noted only ${g.rivals} ${g.rivals === 1 ? "competitor" : "competitors"}. Check a few more to be sure.`
                      : `It isn't in your product list. Worth adding, or making more of?`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="section-title">Competitor tracker</h2>
        <p className="mb-3 text-sm text-muted">
          Prices {base ? "are made up in this sample shop. Add your own" : "you've noted"} on the{" "}
          <Link href={`${base}/prices`} className="text-brand underline">
            Prices page
          </Link>
          , with the date you checked.
        </p>
        {rivals.length === 0 ? (
          <p className="text-sm">Nothing noted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr>
                  <th className={`${cell} font-normal`}>Product</th>
                  <th className={`${cell} font-normal`}>Competitor</th>
                  <th className={`${cell} font-normal`}>Price</th>
                  <th className={`${cell} font-normal`}>What they say</th>
                  <th className="py-2 font-normal">Checked</th>
                </tr>
              </thead>
              <tbody>
                {rivals.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <td className={cell}>{c.product}</td>
                    <td className={cell}>{c.competitor}</td>
                    <td className={`${cell} whitespace-nowrap`}>
                      {rupees(c.price)}
                      {c.before !== null && (
                        <span className="text-muted">
                          {" "}
                          {c.price < c.before ? "▼" : "▲"} was {rupees(c.before)}
                        </span>
                      )}
                    </td>
                    <td className={cell}>{c.claim ?? "—"}</td>
                    <td className="py-2 whitespace-nowrap">{shortDate(c.checked_on)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Title({ sample, children }: { sample: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="section-title">{children}</h2>
      {sample && <Badge tone="plain">Sample</Badge>}
    </div>
  );
}

/** Links to the pages a finding came from. */
function Sources({ report, numbers }: { report: MarketReport | null; numbers: number[] }) {
  const pages = numbers.map((n) => report?.sources[n - 1]).filter((p) => !!p);
  if (pages.length === 0) return null;
  return (
    <p className="text-xs text-muted">
      Source:{" "}
      {pages.slice(0, 3).map((p, i) => (
        <span key={p.url}>
          {i > 0 && ", "}
          <a href={p.url} title={p.title} target="_blank" rel="noreferrer nofollow" className="text-brand underline">
            {new URL(p.url).hostname.replace(/^www\./, "")}
          </a>
        </span>
      ))}
    </p>
  );
}

/** The typical range as a band, with the shop's own figure as a dot. */
function RangeLine({ range: { low, high, yours } }: { range: Range }) {
  const start = Math.min(low, yours ?? low);
  const end = Math.max(high, yours ?? high);
  const room = (end - start) * 0.15;
  const at = (n: number) => ((n - start + room) / (end - start + 2 * room)) * 100;
  return (
    <div aria-hidden className="relative my-3 h-6">
      <div className="absolute inset-x-0 top-1.5 h-3 rounded-full bg-white/90" />
      <div
        className="absolute top-1.5 h-3 rounded-full bg-linear-to-r from-[#d9c4f0] to-[#f6b9a4]"
        style={{ left: `${at(low)}%`, width: `${at(high) - at(low)}%` }}
      />
      {yours !== null && (
        <span className="absolute top-0 size-6 -translate-x-1/2 rounded-full border-[6px] border-[#d9522a] bg-white" style={{ left: `${at(yours)}%` }} />
      )}
    </div>
  );
}
