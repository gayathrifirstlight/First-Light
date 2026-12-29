export type Art = "rose" | "sky" | "mint" | "ember" | "lilac";
export const ARTS: Art[] = ["rose", "sky", "mint", "ember", "lilac"];

/** One of First Light's painted pictures, with the page's main message on it. */
export function PictureBand({ art, children }: { art: Art; children: React.ReactNode }) {
  return (
    <section className="picture picture-side" style={{ backgroundImage: `url(/art/${art}.webp)` }}>
      <div className="relative space-y-4 p-5 sm:p-7">{children}</div>
    </section>
  );
}

export const bandTitle = "max-w-[17em] text-2xl leading-tight font-medium tracking-tight sm:text-[2.1rem]";
