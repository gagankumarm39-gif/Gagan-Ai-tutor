"use client";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
const components: Components = {
  h1: ({ children }) => <h2 className="answer-heading">{children}</h2>,
  h2: ({ children }) => <h2 className="answer-heading">{children}</h2>,
  h3: ({ children }) => <h3 className="answer-subheading">{children}</h3>,
  p: ({ children }) => <p className="answer-paragraph">{children}</p>,
  ul: ({ children }) => <ul className="answer-list">{children}</ul>,
  ol: ({ children }) => <ol className="answer-steps">{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
  blockquote: ({ children }) => <blockquote className="answer-callout">{children}</blockquote>,
  table: ({ children }) => <div className="answer-table-wrap"><table>{children}</table></div>,
  th: ({ children }) => <th>{children}</th>,
  td: ({ children }) => <td>{children}</td>,
  strong: ({ children }) => <strong className="answer-strong">{children}</strong>,
  code: ({ children, className }) => <code className={className?.includes("language-") ? "answer-code-block" : "answer-code"}>{children}</code>,
  pre: ({ children }) => <pre className="answer-pre">{children}</pre>,
  hr: () => <hr className="answer-divider"/>,
};
export default function TeachingAnswer({ text }: { text: string }) {
  return <div className="teaching-answer"><ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} components={components}>{text.replace(/\[\[DIAGRAM:[a-z-]+\]\]/gi, "")}</ReactMarkdown></div>;
}
