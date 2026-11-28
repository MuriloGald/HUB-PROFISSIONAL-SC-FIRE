"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

const components: Components = {
  h3: ({ children }) => <h3 className="text-base font-bold text-foreground mt-5 mb-2">{children}</h3>,
  h4: ({ children }) => <h4 className="text-sm font-bold text-red-600 dark:text-red-400 mt-4 mb-1.5">{children}</h4>,
  p: ({ children }) => <p className="text-sm text-foreground/80 leading-relaxed mb-3">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  em: ({ children }) => <em className="italic text-muted-foreground">{children}</em>,
  ul: ({ children }) => <ul className="list-disc list-inside space-y-1 text-sm text-foreground/80 mb-3 ml-1">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 text-sm text-foreground/80 mb-3 ml-1">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-red-500/50 bg-card pl-4 py-2 my-3 text-sm text-foreground/80 italic">{children}</blockquote>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto my-3 rounded-lg border border-border">
      <table className="w-full text-xs">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-muted">{children}</thead>,
  th: ({ children }) => <th className="px-3 py-2 text-left font-bold text-foreground border-b border-border">{children}</th>,
  td: ({ children }) => <td className="px-3 py-2 text-foreground/80 border-b border-border align-top">{children}</td>,
  hr: () => <hr className="border-border my-4" />,
};

export function ConteudoMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {children}
    </ReactMarkdown>
  );
}
