import Header from "@/components/Header";

/** The pages anyone can open: the first page, log in, sign up and how data is used. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sunrise-tall relative min-h-screen overflow-x-clip px-4 sm:px-6">
      <Header />
      <main className="mx-auto max-w-[77.5rem] pt-8 pb-16">{children}</main>
    </div>
  );
}
