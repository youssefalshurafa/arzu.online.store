import type { ReactNode } from "react";

type Block = { type: "heading"; text: string } | { type: "list"; items: string[] } | { type: "paragraph"; lines: string[] };

/**
 * Parses the admin's simple page format: blank line = new paragraph,
 * "## " = heading, "- " = bullet point. Everything is rendered as text (no HTML).
 */
function parse(source: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of source.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((line) => line.trimEnd()).filter((line) => line.trim() !== "");
    let paragraph: string[] = [];
    let list: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push({ type: "paragraph", lines: paragraph });
      if (list.length) blocks.push({ type: "list", items: list });
      paragraph = [];
      list = [];
    };
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
        flush();
        blocks.push({ type: "heading", text: trimmed.replace(/^#+\s+/, "") });
      } else if (/^[-•*]\s+/.test(trimmed)) {
        if (paragraph.length) {
          blocks.push({ type: "paragraph", lines: paragraph });
          paragraph = [];
        }
        list.push(trimmed.replace(/^[-•*]\s+/, ""));
      } else {
        if (list.length) {
          blocks.push({ type: "list", items: list });
          list = [];
        }
        paragraph.push(trimmed);
      }
    }
    flush();
  }
  return blocks;
}

export function RichText({ source }: { source: string }) {
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-ink-soft">
      {parse(source).map((block, index): ReactNode => {
        if (block.type === "heading") {
          return (
            <h2 key={index} className="pt-4 text-lg font-semibold text-ink">
              {block.text}
            </h2>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={index} className="list-disc space-y-1.5 ps-5 marker:text-rose">
              {block.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index}>
            {block.lines.map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
