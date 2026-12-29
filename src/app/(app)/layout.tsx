import { signOut } from "@/app/auth/actions";
import AskPanel from "@/components/AskPanel";
import Icon from "@/components/Icon";
import Shell from "@/components/Shell";
import { aiIsOn } from "@/lib/ai/client";
import { isDemoAccount } from "@/lib/demo/account";
import { READY_QUESTIONS } from "@/lib/shop/answers";
import { requireUser } from "@/lib/supabase/server";
import { answerReady } from "./ask/actions";

/** Every page a seller sees once they're logged in. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  return (
    <Shell
      base=""
      panel={
        <AskPanel suggestions={READY_QUESTIONS} readyAnswers={aiIsOn() ? undefined : answerReady}>
          <p className="text-center text-xs text-muted">First Light suggests. You decide.</p>
        </AskPanel>
      }
      notice={
        isDemoAccount(user) && (
          <p className="mb-6 rounded-3xl bg-white/60 px-5 py-3 text-sm">
            This is a shared demo login with a made-up shop. Please don&apos;t type anything private in the chat.
          </p>
        )
      }
      account={
        <form action={signOut}>
          <button title={user.email} className="flex w-full items-center gap-3 rounded-full px-4 py-2.5 hover:bg-white/50">
            <Icon name="logout" />
            Log out
          </button>
        </form>
      }
    >
      {children}
    </Shell>
  );
}
