import { Fragment, type ReactNode } from 'react'

/**
 * Minimal, safe markdown renderer for admin-editable content.
 * Supported: `## h2`, `### h3`, `- list`, blank-line paragraphs, `**bold**`
 * and `[label](https://…)` links. Text is rendered as React text nodes,
 * so HTML/JS in content is never executed.
 */

export type Block = { type: 'h2' | 'h3' | 'p'; text: string } | { type: 'ul'; items: string[] }

export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: string[] | null = null

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'p', text: paragraph.join(' ') })
    paragraph = []
  }
  const flushList = () => {
    if (list?.length) blocks.push({ type: 'ul', items: list })
    list = null
  }

  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim()
    if (!line) {
      flushParagraph()
      flushList()
    } else if (line.startsWith('### ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'h3', text: line.slice(4) })
    } else if (line.startsWith('## ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'h2', text: line.slice(3) })
    } else if (/^[-*•]\s+/.test(line)) {
      flushParagraph()
      list ??= []
      list.push(line.replace(/^[-*•]\s+/, ''))
    } else {
      flushList()
      paragraph.push(line)
    }
  }
  flushParagraph()
  flushList()
  return blocks
}

const SAFE_URL = /^(https?:\/\/|mailto:|tel:|\/)/i

export function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = pattern.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    if (m[1])
      nodes.push(
        <strong key={i++} className="text-foreground font-semibold">
          {m[1]}
        </strong>,
      )
    else if (m[2] && m[3]) {
      const href = m[3]
      nodes.push(
        SAFE_URL.test(href) ? (
          <a
            key={i++}
            href={href}
            className="text-primary font-medium underline underline-offset-2"
            rel="noopener noreferrer"
            target={href.startsWith('http') ? '_blank' : undefined}
          >
            {m[2]}
          </a>
        ) : (
          <Fragment key={i++}>{m[2]}</Fragment>
        ),
      )
    }
    last = pattern.lastIndex
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

export function SafeMarkdown({ source, className }: { source: string; className?: string }) {
  const blocks = parseBlocks(source)
  return (
    <div className={className ?? 'prose-content'}>
      {blocks.map((b, idx) => {
        switch (b.type) {
          case 'h2':
            return <h2 key={idx}>{renderInline(b.text)}</h2>
          case 'h3':
            return <h3 key={idx}>{renderInline(b.text)}</h3>
          case 'ul':
            return (
              <ul key={idx}>
                {b.items.map((it, j) => (
                  <li key={j}>{renderInline(it)}</li>
                ))}
              </ul>
            )
          default:
            return <p key={idx}>{renderInline(b.text)}</p>
        }
      })}
    </div>
  )
}

/** Splits FAQ markdown (`### Question` + answer) into accordion items. */
export function parseFaq(source: string): { question: string; answer: string }[] {
  const items: { question: string; answer: string[] }[] = []
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    if (raw.trim().startsWith('### ')) items.push({ question: raw.trim().slice(4), answer: [] })
    else items.at(-1)?.answer.push(raw)
  }
  return items.map((i) => ({ question: i.question, answer: i.answer.join('\n').trim() }))
}
