/** Shows an answer written with simple markdown: paragraphs, "- " lists and **bold**. */
export default function Answer({ text }: { text: string }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  let startNew = true;
  for (const line of text.split("\n")) {
    if (!line.trim()) {
      startNew = true;
      continue;
    }
    const list = /^\s*[-*•]\s+/.test(line);
    const last = blocks[blocks.length - 1];
    const content = list ? line.replace(/^\s*[-*•]\s+/, "") : line;
    if (last && last.list === list && (list || !startNew)) last.lines.push(content);
    else blocks.push({ list, lines: [content] });
    startNew = false;
  }
  return (
    <div className="space-y-2">
      {blocks.map((b, i) =>
        b.list ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {b.lines.map((l, j) => (
              <li key={j}>
                <Bold text={l} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <Bold text={b.lines.join(" ")} />
          </p>
        ),
      )}
    </div>
  );
}

function Bold({ text }: { text: string }) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));
}
