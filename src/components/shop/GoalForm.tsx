export default function GoalForm({ goal, action }: { goal: number | null; action: (formData: FormData) => Promise<void> }) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-2 text-sm">
      <label>
        Orders I want each month
        <input key={goal} name="order_goal" type="number" min={1} max={100000} defaultValue={goal ?? ""} className="input w-32" />
      </label>
      <button className="btn-secondary">Save goal</button>
    </form>
  );
}
