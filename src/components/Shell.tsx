import { Dock, SideMenu } from "./AppMenu";
import Logo from "./Logo";

/** The glass panel around every page of a shop: menu, page and assistant. */
export default function Shell({
  base,
  panel,
  notice,
  topRight,
  account,
  children,
}: {
  base: "" | "/demo";
  panel: React.ReactNode;
  /** A line above every page, such as "this is a sample shop". */
  notice?: React.ReactNode;
  /** Beside the logo on phones. */
  topRight?: React.ReactNode;
  /** The last item in the menus. */
  account?: React.ReactNode;
  children: React.ReactNode;
}) {
  const home = base || "/dashboard";
  return (
    <div className="sunrise min-h-screen lg:p-6">
      <div className="shell mx-auto max-w-[96rem] px-4 pt-4 pb-32 lg:grid lg:min-h-[calc(100vh-3rem)] lg:items-start lg:gap-7 lg:rounded-[2.75rem] lg:border-[1.5px] lg:border-white/75 lg:bg-white/25 lg:p-7">
        <header className="flex items-center justify-between gap-3 pb-6 lg:hidden">
          <Logo href={home} />
          {topRight}
        </header>
        <div className="sticky top-7 hidden lg:block">
          <Logo href={home} />
          <SideMenu base={base}>{account}</SideMenu>
        </div>
        <main className="min-w-0">
          {notice}
          {children}
        </main>
        {panel}
      </div>
      <Dock base={base}>{account}</Dock>
    </div>
  );
}
