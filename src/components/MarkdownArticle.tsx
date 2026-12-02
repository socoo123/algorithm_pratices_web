import { useEffect, useMemo, useState } from 'react';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype, { defaultHandlers } from 'remark-rehype';
import { unified } from 'unified';
import { MermaidBlock } from './MermaidBlock';
import { copyText } from '../lib/format';

type Segment = { type: 'md' | 'mermaid'; content: string };

function splitMarkdown(source: string): Segment[] {
  const parts = source.split(/```mermaid\n([\s\S]*?)```/g);
  const segments: Segment[] = [];
  for (let i = 0; i < parts.length; i++) {
    const chunk = parts[i];
    if (!chunk) continue;
    if (i % 2 === 1) segments.push({ type: 'mermaid', content: chunk.trim() });
    else segments.push({ type: 'md', content: chunk });
  }
  return segments;
}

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
    return {
      type: 'element', tagName: 'figure', properties: { className: ['reading-figure'] },
      children: [
        image,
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

function MarkdownChunk({ source }: { source: string }) {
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

  if (error) {
    return <pre className="whitespace-pre-wrap text-sm text-dracula-red">渲染失败：{error}</pre>;
  }
  if (html === null) {
    return <p className="text-sm text-dracula-comment">排版中…</p>;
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

  return (
    <article className="prose-solution space-y-5">
      {segments.map((seg, i) =>
        seg.type === 'mermaid' ? (
          <MermaidBlock key={`m-${i}-${seg.content.slice(0, 24)}`} chart={seg.content} />
        ) : (
          <MarkdownChunk key={`t-${i}-${seg.content.length}`} source={seg.content} />
        ),
      )}
      <p className="pt-2 text-xs text-dracula-comment">提示：双击代码块可复制</p>
    </article>
  );
}
