import { connection } from "next/server";
import Chat from "@/components/shop/Chat";
import { sampleShop } from "@/lib/demo/sampleShop";
import { READY_QUESTIONS, readyAnswer } from "@/lib/shop/answers";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoAskPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  const shop = sampleShop(today);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Ask First Light</h1>
      <p className="text-muted">
        Pick a question to see the kind of answer you get. With your own account you can type anything, including
        questions about your market.
      </p>
      <Chat
        suggestions={READY_QUESTIONS}
        readyAnswers={Object.fromEntries(READY_QUESTIONS.map((q) => [q, readyAnswer(q, shop, today)!]))}
      />
    </div>
  );
}
