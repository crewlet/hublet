import { Fragment, type ReactNode } from 'react';
import { InlineCode } from '@crewlethq/ui/InlineCode';
import { markdownCodeText, markdownInline, parseMarkdown, type MarkdownBlock } from '@crewlethq/ui/Markdown';
import { href } from '../app/router';
import { slugOf } from '../data/docs';
import { Code } from './Code';
import { TableFrame } from './TableFrame';
import './markdown.css';

/** Where a link without a scheme leads, `#a-heading` or a file beside the text: a route of the site, or a whole address. */
export type Resolve = (to: string) => string;

/** A route stays on the site, an address opens beside it, and a link nobody can resolve is its words alone. */
const link = (to: string, body: ReactNode, key: number, resolve?: Resolve): ReactNode => {
  const at = /^[a-z][a-z0-9+.-]*:/i.test(to) ? to : resolve?.(to) ?? '';
  if (at.startsWith('/')) return <a key={key} href={href(at)}>{body}</a>;
  // A README is somebody else's text, so nothing but these two kinds of address becomes a link.
  return /^(https:\/\/|mailto:)/i.test(at) ? <a key={key} href={at} target="_blank" rel="nofollow noreferrer">{body}</a> : <Fragment key={key}>{body}</Fragment>;
};

/** Up to this many characters a name in code is never broken over two lines. */
const WHOLE = 28;

/** The kit's reader takes ever longer over long runs of marks. Nobody writes such a text to be read, so it is shown as it is. */
const isReadable = (text: string): boolean => text.length <= 4000 && text.split('![').length <= 20;

/** One run of text with its bold, code and links. The data's own short texts (a hint, a step) are such a run. */
export function Inline({ text, resolve }: { text: string; resolve?: Resolve }): ReactNode {
  if (!isReadable(text)) return text;
  const out: ReactNode[] = [];
  let at = 0, key = 0;
  for (const m of markdownInline(text)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    const g = m.groups, strong = g.strong ?? g.strongUnder, em = g.em ?? g.emUnder;
    if (g.esc !== undefined) out.push(g.esc);
    else if (g.code !== undefined) { const code = markdownCodeText(g.code); out.push(<InlineCode key={key++} className={code.length <= WHOLE ? 'md-whole' : undefined}>{code}</InlineCode>); }
    else if (g.label !== undefined && g.href !== undefined) out.push(link(g.href, <Inline text={g.label} />, key++, resolve));
    else if (g.auto !== undefined) out.push(link(g.auto, g.auto, key++, resolve));
    else if (strong !== undefined) out.push(<strong key={key++}><Inline text={strong} resolve={resolve} /></strong>);
    else if (em !== undefined) out.push(<em key={key++}><Inline text={em} resolve={resolve} /></em>);
    else if (g.del !== undefined) out.push(<del key={key++}><Inline text={g.del} resolve={resolve} /></del>);
    else out.push(text.slice(m.index, m.end));
    at = m.end;
  }
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}

const HEAD = ['h2', 'h2', 'h2', 'h3', 'h4', 'h4', 'h4'] as const;

function Block({ block, resolve }: { block: MarkdownBlock; resolve?: Resolve }): ReactNode {
  switch (block.kind) {
    case 'heading': { const H = HEAD[block.level] ?? 'h4'; return <H id={slugOf(block.text)}><Inline text={block.text} resolve={resolve} /></H>; }
    case 'paragraph': return <p><Inline text={block.text} resolve={resolve} /></p>;
    case 'code': return <Code code={block.text} language={block.lang || undefined} />;
    case 'quote': case 'callout': return <blockquote><Blocks blocks={block.blocks} resolve={resolve} /></blockquote>;
    case 'list': { const L = block.ordered ? 'ol' : 'ul'; return <L start={block.ordered ? block.start : undefined}>{block.items.map((item, i) => <li key={i}><Blocks blocks={item.blocks} resolve={resolve} /></li>)}</L>; }
    case 'table': return <TableFrame label="Table" wrap rowKey={(r) => r.join('|')} rows={block.rows} columns={block.head.map((head, i) => ({ head: head || ' ', text: true, cell: (r: string[]) => (r[i] ? <Inline text={r[i]} resolve={resolve} /> : undefined) }))} />;
    case 'rule': return <hr />;
  }
}
const Blocks = ({ blocks, resolve }: { blocks: MarkdownBlock[]; resolve?: Resolve }) => <>{blocks.map((b, i) => <Block key={i} block={b} resolve={resolve} />)}</>;

/**
 * Markdown from a README, drawn in the site's type: text at the measure, code and tables in their frames at the full width of the column they are in.
 * Headings get an id from their words (`slugOf`), so an outline and links can land on them. `resolve` turns a link to another section into its page.
 */
export function Markdown({ source, resolve }: { source: string; resolve?: Resolve }) {
  return <div className="md"><Blocks blocks={parseMarkdown(source)} resolve={resolve} /></div>;
}
