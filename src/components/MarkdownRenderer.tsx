import type { ReactNode } from 'react';

interface MarkdownRendererProps {
  markdown: string;
}

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*)|(`[^`]+`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const [full, bold, code, link, linkText, linkHref] = match;
    if (bold) {
      parts.push(
        <strong key={key++} className="font-semibold text-[#111827]">
          {bold.slice(2, -2)}
        </strong>,
      );
    } else if (code) {
      parts.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 text-[12px] font-mono bg-[#F1F5F9] text-[#0F766E] rounded"
        >
          {code.slice(1, -1)}
        </code>,
      );
    } else if (link && linkText && linkHref) {
      const safeHref = linkHref.startsWith('https://') || linkHref.startsWith('http://') ? linkHref : '#';
      parts.push(
        <a
          key={key++}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#0F766E] underline underline-offset-2 hover:text-[#115E59]"
        >
          {linkText}
        </a>,
      );
    } else {
      parts.push(full);
    }
    lastIndex = match.index + full.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownRenderer({ markdown }: MarkdownRendererProps) {
  const lines = markdown.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (trimmed === '---' || trimmed === '***') {
      blocks.push(<hr key={key++} className="border-[#E2E6EC] my-5" />);
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <div key={key++} className="my-3 rounded-lg overflow-hidden border border-[#232833] bg-[#111318]">
          {lang && (
            <div className="px-3.5 py-1.5 bg-[#161A22] border-b border-[#232833] text-[11px] font-mono text-[#94A3B8]">
              {lang}
            </div>
          )}
          <pre className="p-3.5 text-xs leading-relaxed font-mono text-[#E2E8F0] overflow-x-auto term-scroll">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>,
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1
          key={key++}
          className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] pb-2 border-b border-[#E2E6EC]"
        >
          {renderInline(trimmed.slice(2))}
        </h1>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2
          key={key++}
          className="font-display text-lg sm:text-xl font-semibold text-[#111827] mt-6 mb-2"
        >
          {renderInline(trimmed.slice(3))}
        </h2>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3
          key={key++}
          className="font-display text-base font-semibold text-[#111827] mt-4 mb-1.5"
        >
          {renderInline(trimmed.slice(4))}
        </h3>,
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={key++}
          className="my-3 px-4 py-2.5 rounded-lg bg-[#F8F9FA] border border-[#E2E6EC] text-sm text-[#374151]"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      );
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const parseRow = (rowStr: string) =>
        rowStr
          .trim()
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(trimmed);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }

      blocks.push(
        <div key={key++} className="my-3 overflow-x-auto border border-[#E2E6EC] rounded-lg">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8F9FA] border-b border-[#E2E6EC] text-[#374151]">
                {headers.map((h, idx) => (
                  <th key={idx} className="py-2.5 px-3.5 font-semibold">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#F8F9FA]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="py-2.5 px-3.5 text-[#374151]">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Unordered or checklist list
    if (trimmed.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <ul key={key++} className="my-2.5 space-y-1.5 pl-5 list-disc text-sm text-[#374151]">
          {items.map((item, idx) => {
            if (item.startsWith('[ ] ')) {
              return (
                <li key={idx} className="list-none -ml-5 flex items-baseline gap-2">
                  <span aria-hidden="true" className="font-mono text-xs text-[#6B7280]">
                    [ ]
                  </span>
                  <span>{renderInline(item.slice(4))}</span>
                </li>
              );
            }
            return <li key={idx}>{renderInline(item)}</li>;
          })}
        </ul>,
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={key++} className="my-2.5 space-y-1.5 pl-5 list-decimal text-sm text-[#374151]">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Standard paragraph
    blocks.push(
      <p key={key++} className="my-2.5 text-sm leading-relaxed text-[#374151]">
        {renderInline(trimmed)}
      </p>,
    );
    i++;
  }

  return <article className="p-5 sm:p-7 bg-white text-[#111827] space-y-1">{blocks}</article>;
}
