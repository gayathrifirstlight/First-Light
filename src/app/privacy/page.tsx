export const metadata = { title: "Your data · First Light" };

export default function PrivacyPage() {
  return (
    <article className="max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">How your data is used</h1>
      <p>First Light is an early version, shared with a small group of sellers to try out.</p>
      <h2 className="text-lg font-semibold">What we keep</h2>
      <p>
        The orders, enquiries, prices and ad reports you add, your business name and what you sell, your weekly lists and monthly briefs, and the questions you
        ask in the chat with their answers. Other sellers can&apos;t see any of it. The person who runs First Light can,
        and uses it to fix problems and make the app better.
      </p>
      <h2 className="text-lg font-semibold">What goes to the AI</h2>
      <p>
        First Light uses Claude, made by Anthropic. When you ask a question, write a weekly list or monthly brief, or import an order
        sheet, the details needed for that are sent to Claude. That can include customer names and orders, and a few
        example rows from a sheet you import.
      </p>
      <h2 className="text-lg font-semibold">The daily email</h2>
      <p>
        If it&apos;s switched on, your daily update is sent to your own email address through a service called Resend. It
        has your sales numbers and can include customer names. You can stop it under Settings or from any of the emails.
      </p>
      <h2 className="text-lg font-semibold">What we never do</h2>
      <p>
        First Light doesn&apos;t change your Shopify, Instagram, ads or sheets, and it doesn&apos;t message your customers.
      </p>
      <h2 className="text-lg font-semibold">Deleting your data</h2>
      <p>You can delete everything you&apos;ve added at any time, under Settings.</p>
    </article>
  );
}
