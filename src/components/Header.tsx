import Link from "next/link";
import { connection } from "next/server";
import { supabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import Logo from "./Logo";

/** The top of the public pages. */
export default async function Header() {
  await connection(); // always render per request (shows who is logged in)
  const canSignUp = !!supabaseConfig(); // there are no accounts until the database is connected
  let signedIn = false;
  if (canSignUp) {
    const supabase = await createClient();
    signedIn = !!(await supabase.auth.getUser()).data.user;
  }

  return (
    <header className="mx-auto flex max-w-[77.5rem] items-center gap-2 py-5 sm:gap-3">
      <Logo href="/" />
      <nav className="mx-auto hidden gap-2 md:flex" aria-label="First Light">
        <Link href="/#what-it-does" className="pill">
          What it does
        </Link>
        <Link href="/demo" className="pill">
          Sample shop
        </Link>
        <Link href="/privacy" className="pill">
          Your data
        </Link>
      </nav>
      <div className="ml-auto flex gap-2 md:ml-0">
        {signedIn ? (
          <Link href="/dashboard" className="btn">
            Open my shop
          </Link>
        ) : !canSignUp ? (
          <Link href="/demo" className="btn">
            Try it now
          </Link>
        ) : (
          <>
            <Link href="/login" className="btn-secondary px-4 sm:px-5">
              Log in
            </Link>
            <Link href="/signup" className="btn px-4 sm:px-6">
              Sign up
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
