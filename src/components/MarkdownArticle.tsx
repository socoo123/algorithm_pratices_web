import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype, { defaultHandlers } from 'remark-rehype';
import { unified } from 'unified';
import { MermaidBlock } from './MermaidBlock';
import type { DemoDefinition } from './DemoPlayer';
import { copyText } from '../lib/format';

type DemoProps = { children: ReactNode };
function lazyDemo(load: () => Promise<{ default: DemoDefinition }>) {
  return lazy(async () => {
    try {
      const [{ default: Player }, { default: demo }] = await Promise.all([import('./DemoPlayer'), load()]);
      return { default: ({ children }: DemoProps) => <Player demo={demo}>{children}</Player> };
    } catch {
      // Stale deployment chunks must not hide the chapter's original diagram and text.
      return { default: ({ children }: DemoProps) => <>{children}</> };
    }
  });
}
// Only top-level modules are demos; chapter-specific helpers can live in subdirectories.
const demos: Record<string, ComponentType<DemoProps> | undefined> = Object.create(null);
for (const [path, load] of Object.entries(import.meta.glob<{ default: DemoDefinition }>('./demos/*.ts'))) {
  const name = path.slice('./demos/'.length, -'.ts'.length);
  const id = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  demos[id] = lazyDemo(load);
}

type Segment = { type: 'md' | 'mermaid'; content: string } | { type: 'demo'; id: string; content: string };

function splitMarkdown(source: string): Segment[] {
  const blocks = /```mermaid\r?\n([\s\S]*?)```|^<!-- clrs-demo:([a-z][a-z0-9-]*) -->\r?\n([\s\S]*?)^<!-- \/clrs-demo -->\r?$/gm;
  const segments: Segment[] = [];
  let start = 0;
  for (const match of source.matchAll(blocks)) {
    if (match.index > start) segments.push({ type: 'md', content: source.slice(start, match.index) });
    segments.push(match[1] === undefined
      ? { type: 'demo', id: match[2], content: match[3].trim() }
      : { type: 'mermaid', content: match[1].trim() });
    start = match.index + match[0].length;
  }
  if (start < source.length) segments.push({ type: 'md', content: source.slice(start) });
  return segments;
}

// Reserve each plate's space before its lazy SVG loads.
type Plate = { size: [number, number]; stacked?: [number, number] };
const treePlates: Record<string, Plate | undefined> = {
  '/clrs/figures/08-comparison-tree.svg': { size: [510, 334], stacked: [270, 308] },
  '/clrs/figures/12-search-tree.svg': { size: [340, 358] },
  '/clrs/figures/12-direct-successor.svg': { size: [450, 286], stacked: [221, 570] },
  '/clrs/figures/12-deep-successor.svg': { size: [290, 278] },
  '/clrs/figures/13-black-height.svg': { size: [333, 361] },
  '/clrs/figures/13-left-rotation.svg': { size: [603, 317], stacked: [318, 583] },
  '/clrs/figures/13-insert-result.svg': { size: [322, 318] },
  '/clrs/figures/13-delete-repair.svg': { size: [807, 402], stacked: [271, 1159] },
  '/clrs/figures/13-sentinel-parent.svg': { size: [551, 404], stacked: [266, 759] },
  '/clrs/figures/18-split-child.svg': { size: [586, 319], stacked: [296, 665] },
  '/clrs/figures/34-cover-gadget.svg': { size: [903, 160], stacked: [323, 508] },
};

const readingHandlers: Pick<typeof defaultHandlers, 'paragraph' | 'table'> = {
  table(state, node) {
    return {
      type: 'element', tagName: 'div', properties: { className: ['reading-table'] },
      children: [defaultHandlers.table(state, node)],
    };
  },
  paragraph(state, node) {
    const [child] = node.children;
    if (node.children.length !== 1 || child.type !== 'image' || !child.alt) {
      return defaultHandlers.paragraph(state, node);
    }
    const image = defaultHandlers.image(state, child);
    const src = String(image.properties.src);
    // Public assets also live under the repository prefix on GitHub Pages.
    if (src.startsWith('/') && !src.startsWith('//')) {
      image.properties.src = import.meta.env.BASE_URL + src.slice(1);
    }
    image.properties.loading = 'lazy';
    const tree = treePlates[src];
    if (tree) [image.properties.width, image.properties.height] = tree.size;
    return {
      type: 'element', tagName: 'figure',
      properties: { className: tree ? ['reading-figure', 'tree-plate'] : ['reading-figure'] },
      children: [
        tree?.stacked ? {
          type: 'element', tagName: 'picture', properties: {},
          children: [
            { type: 'element', tagName: 'source', properties: {
              media: '(max-width: 48rem)', srcSet: String(image.properties.src).replace(/\.svg$/, '-narrow.svg'),
              width: tree.stacked[0], height: tree.stacked[1],
            }, children: [] },
            image,
          ],
        } : image,
        {
          type: 'element', tagName: 'figcaption', properties: { ariaHidden: 'true' },
          children: [{ type: 'text', value: child.alt }],
        },
      ],
    };
  },
};

const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { handlers: readingHandlers })
  .use(rehypePrettyCode, {
    theme: { light: 'github-light', dark: 'github-dark-dimmed' },
    keepBackground: false,
    bypassInlineCode: true,
  })
  .use(rehypeStringify);

async function markdownToHtml(source: string): Promise<string> {
  return String(await markdownProcessor.process(source));
}

function MarkdownChunk({ source, alignDemo }: { source: string; alignDemo?: boolean }) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    void markdownToHtml(source)
      .then((out) => {
        if (!cancelled) setHtml(out);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  // Until the tail renders, scrolling is clamped to the unfinished article.
  useEffect(() => {
    if (html === null || !alignDemo || !location.hash) return;
    const figure = document.getElementById(location.hash.slice(1));
    if (figure?.classList.contains('clrs-demo-anchor') && !figure.parentElement?.querySelector(':scope > [aria-busy="true"]')) figure.scrollIntoView();
  }, [html, alignDemo]);

  if (error) {
    return <pre className="whitespace-pre-wrap text-sm text-dracula-red">渲染失败：{error}</pre>;
  }
  if (html === null) {
    return <p aria-busy="true" className="text-sm text-dracula-comment">排版中…</p>;
  }

  return (
    <div
      className="markdown-html"
      dangerouslySetInnerHTML={{ __html: html }}
      onDoubleClick={(e) => {
        const pre = (e.target as HTMLElement).closest('pre');
        if (pre) void copyText(pre.textContent ?? '');
      }}
    />
  );
}

export function MarkdownArticle({ source }: { source: string }) {
  const segments = useMemo(() => splitMarkdown(source), [source]);
  const hasDemos = segments.some((seg) => seg.type === 'demo');

  return (
    <article className="prose-solution space-y-5">
      {segments.map((seg, i) => {
        if (seg.type === 'mermaid') return <MermaidBlock key={`m-${i}-${seg.content.slice(0, 24)}`} chart={seg.content} />;
        if (seg.type === 'demo') {
          const Demo = demos[seg.id];
          const plate = <MarkdownChunk source={seg.content} />;
          return <div id={seg.id} key={seg.id} className="clrs-demo-anchor">
            {Demo ? <Suspense fallback={plate}><Demo>{plate}</Demo></Suspense> : plate}
          </div>;
        }
        return <MarkdownChunk key={`t-${i}-${seg.content.length}`} source={seg.content} alignDemo={hasDemos} />;
      })}
      <p className="pt-2 text-xs text-dracula-comment">提示：双击代码块可复制</p>
    </article>
  );
}
