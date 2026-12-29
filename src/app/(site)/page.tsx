import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/Icon";
import type { Art } from "@/components/shop/Picture";
import { sampleShop } from "@/lib/demo/sampleShop";
import { rupees } from "@/lib/format";
import { findActions } from "@/lib/shop/brief";
import { addDays, daysBetween, todayInIndia } from "@/lib/shop/dates";
import { inPeriod, lastThirtyDays, lostReasons } from "@/lib/shop/enquiries";
import { upcomingFestivals } from "@/lib/shop/festivals";
import { campaigns } from "@/lib/shop/insights";
import { checkPrice } from "@/lib/shop/prices";
import { supabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import desktop from "../../../public/preview/today.webp";
import phone from "../../../public/preview/today-phone.webp";

export default async function Home() {
  const canSignUp = !!supabaseConfig(); // there are no accounts until the database is connected
  if (canSignUp) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect("/dashboard");
  }
  return (
    <>
      <section className="pt-4 text-center sm:pt-6">
        <span aria-hidden className="orb size-20 sm:size-24" />
        <h1 className="mx-auto mt-6 max-w-[10em] text-[2.7rem] leading-[1.08] font-medium tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">
          Wake up to your whole shop in one place
        </h1>
        <p className="mx-auto mt-5 max-w-xl sm:text-lg">
          Instagram, WhatsApp and Shopify orders, together with your ads. Every morning First Light tells you what sold, who hasn&apos;t paid and what
          to do first.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          {canSignUp ? (
            <>
              <Link href="/signup" className="btn min-h-13 px-7 text-base">
                <Icon name="upload" />
                Start with my order sheet
              </Link>
              <Link href="/demo" className="btn-secondary min-h-13 px-7 text-base">
                Look around a sample shop
              </Link>
            </>
          ) : (
            <>
              <Link href="/demo" className="btn min-h-13 px-7 text-base">
                Try the sample shop
                <Icon name="arrow" />
              </Link>
              <Link href="/demo/import" className="btn-secondary min-h-13 px-7 text-base">
                See it read an order sheet
              </Link>
            </>
          )}
        </div>
        <Link
          href="/demo"
          className="mx-auto mt-10 block max-w-[72rem] rounded-[1.9rem] border-[1.5px] border-white/80 bg-white/40 p-2 shadow-2xl shadow-[#8a3f6a]/25 sm:mt-12 sm:rounded-[2.5rem] sm:p-3.5"
        >
          <Image
            src={desktop}
            alt="The Today page of a sample shop: three things worth doing this week with the money involved, sales, orders and ads, and the assistant beside them"
            priority
            sizes="(min-width: 1180px) 1120px, 95vw"
            className="hidden rounded-[1.75rem] sm:block"
          />
          <Image
            src={phone}
            alt="The Today page of a sample shop on a phone: things worth doing this week with the money involved"
            priority
            sizes="95vw"
            className="rounded-[1.5rem] sm:hidden"
          />
        </Link>
      </section>

      <Features />

      <section className="card mt-16 grid gap-7 sm:grid-cols-2 sm:p-9 lg:grid-cols-4">
        <h2 className="text-3xl font-medium tracking-tight sm:col-span-2 lg:col-span-4">Your shop&apos;s data stays yours</h2>
        <Pledge icon="hand" title="Never messages your customers">
          You copy a message and send it yourself.
        </Pledge>
        <Pledge icon="lock" title="Never changes your accounts">
          Shopify, Instagram, ads and sheets stay as they are.
        </Pledge>
        <Pledge icon="hidden" title="Other sellers can't see it">
          Your orders, prices and customers stay out of their view.
        </Pledge>
        <Pledge icon="bin" title="Delete it whenever you like">
          Remove everything you&apos;ve added from Settings.
        </Pledge>
        <p className="text-sm sm:col-span-2 lg:col-span-4">
          <Link href="/privacy" className="text-brand underline underline-offset-4">
            How your data is used
          </Link>
        </p>
      </section>
    </>
  );
}

/** What First Light does, each with a real result from the sample shop. */
function Features() {
  const today = todayInIndia();
  const shop = sampleShop(today);
  const unpaid = findActions(shop, today).find((a) => a.id === "unpaid");
  const ads = campaigns(shop.ads, { from: addDays(today, -29), to: today })
    .filter((c) => c.returnOnAds !== null)
    .sort((a, b) => b.returnOnAds! - a.returnOnAds!);
  const priced = shop.products
    .map((p) => ({ name: p.name, check: checkPrice(p, today) }))
    .filter((p) => p.check.gap !== null)
    .sort((a, b) => a.check.gap! - b.check.gap!)[0];
  const reason = lostReasons(inPeriod(shop.enquiries, lastThirtyDays(today).now))[0];
  const festival = upcomingFestivals(today, 1)[0];
  const days = festival && daysBetween(today, festival.date);

  return (
    <section id="what-it-does" className="scroll-mt-6 pt-20 sm:pt-24">
      <h2 className="mx-auto mb-10 max-w-[15em] text-center text-3xl leading-tight font-medium tracking-tight text-balance sm:text-[2.75rem]">
        It tells you what to do, not just what happened
      </h2>
      <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        <Feature art="rose" title="Collect what you're owed" text="Every unpaid order from every app, with a WhatsApp message ready to copy.">
          {unpaid?.stake && <Big n={rupees(unpaid.stake.amount)}>still to come in</Big>}
        </Feature>
        <Feature art="sky" title="See which ads pay you back" text="What each ad brought back for every ₹1 you spent on it.">
          <ul className="w-56 space-y-2.5">
            {ads.slice(0, 2).map((c) => (
              <li key={c.campaign}>
                <span className="flex justify-between gap-3">
                  {c.campaign} <strong className="font-semibold">₹{c.returnOnAds}</strong>
                </span>
                <span className="mt-1 block h-2.5 rounded-full bg-[#efe6f5]">
                  <span className="block h-full rounded-full bg-glow" style={{ width: `${(c.returnOnAds! / ads[0].returnOnAds!) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </Feature>
        <Feature art="mint" title="Price with confidence" text="Your price beside others', and what each sale leaves you.">
          {priced && (
            <Big n={priced.check.gap === 0 ? "The same" : `${Math.abs(priced.check.gap!)}% ${priced.check.gap! < 0 ? "lower" : "higher"}`}>
              {priced.name}, against {priced.check.competitors} competitors
            </Big>
          )}
        </Feature>
        <Feature art="lilac" title="Know why they didn't buy" text="Log each enquiry in a few seconds and the reasons add up.">
          {reason && <Big n={`${reason.count} times`}>the reason was &ldquo;{reason.reason.toLowerCase()}&rdquo;</Big>}
        </Feature>
        <Feature art="ember" title="Be ready for each festival" text="When to order materials, start posting and close orders.">
          {festival && (
            <Big n={days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"}`}>
              {days === 0 ? "is" : "to"} {festival.name}
            </Big>
          )}
        </Feature>
        <Feature art="sky" title="Just ask" text="Type a question about your shop or market and get a plain answer.">
          <p className="flex items-center gap-3">
            <span aria-hidden className="orb size-8" />
            What&apos;s selling best, and where?
          </p>
        </Feature>
      </div>
      <p className="mt-8 text-center text-sm text-muted">These numbers come from Marigold Studio, our made-up sample shop.</p>
    </section>
  );
}

function Feature({ art, title, text, children }: { art: Art; title: string; text: string; children: ReactNode }) {
  return (
    <article>
      <div className="picture grid h-56 place-items-center p-4" style={{ backgroundImage: `url(/art/${art}.webp)` }}>
        <div className="rounded-3xl bg-white/95 px-6 py-4 text-sm shadow-xl shadow-[#7c4d6a]/20">{children}</div>
      </div>
      <h3 className="mt-4 text-xl font-medium tracking-tight">{title}</h3>
      <p className="mt-1 text-muted">{text}</p>
    </article>
  );
}

function Big({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p>
      <strong className="block text-[2.1rem] leading-tight font-medium tracking-tight">{n}</strong>
      {children}
    </p>
  );
}

function Pledge({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <div>
      <Icon name={icon} className="size-7 text-brand" />
      <h3 className="mt-3 font-semibold">{title}</h3>
      <p className="mt-0.5 text-sm text-muted">{children}</p>
    </div>
  );
}
