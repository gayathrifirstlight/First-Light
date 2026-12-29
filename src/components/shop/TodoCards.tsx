import Link from "next/link";
import { rupees } from "@/lib/format";
import type { Action } from "@/lib/shop/brief";
import Icon from "../Icon";
import { ARTS } from "./Picture";

/** The week's suggestions as picture cards, the most useful one largest. Each opens the full suggestion. */
export default function TodoCards({ actions, base }: { actions: Action[]; base: "" | "/demo" }) {
  return (
    <ul className={`grid gap-3.5 ${["", "", "sm:grid-cols-[1.4fr_1fr]", "sm:grid-cols-[1.4fr_1fr_1fr]"][Math.min(actions.length, 3)]}`}>
      {actions.slice(0, 3).map((a, i) => {
        const money = a.stake && a.stake.amount > 0 ? a.stake : null;
        return (
          <li key={a.id}>
            <Link
              href={`${base}/actions#${a.id}`}
              className={`picture picture-fade group flex flex-col justify-end sm:h-64 ${i === 0 ? "h-60" : "h-48"}`}
              style={{ backgroundImage: `url(/art/${ARTS[i]}.webp)` }}
            >
              <span className="relative block p-4 pr-16">
                {money && (
                  <span className={`block font-medium tracking-tight ${i === 0 ? "text-[2.6rem] leading-tight sm:text-5xl" : "text-3xl"}`}>
                    {rupees(money.amount)}
                    <span className="sr-only"> {money.label}. </span>
                  </span>
                )}
                <span className={`mt-1 block leading-snug font-medium ${i === 0 ? "text-lg" : "text-[0.9375rem]"}`}>{a.title}</span>
              </span>
              <span className="absolute right-3.5 bottom-3.5 flex size-11 items-center justify-center rounded-full bg-white text-brand shadow-lg shadow-[#a34e5c]/30 transition-transform group-hover:translate-x-0.5">
                <Icon name="arrow" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
