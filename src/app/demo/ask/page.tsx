import { AskGreeting } from "@/components/AskPanel";
import Chat from "@/components/shop/Chat";
import { visitSample } from "@/lib/demo/visit";
import { READY_QUESTIONS, readyReplies } from "@/lib/shop/answers";

export default async function DemoAskPage() {
  const { today, shop } = await visitSample();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="page-title">Ask First Light</h1>
      <p className="text-muted">
        Pick a question to see the kind of answer you get. With your own account you can type anything, including questions about your market.
      </p>
      <div className="card bg-white/65">
        <Chat intro={<AskGreeting />} suggestions={READY_QUESTIONS} readyAnswers={readyReplies(shop, today)} />
      </div>
    </div>
  );
}
