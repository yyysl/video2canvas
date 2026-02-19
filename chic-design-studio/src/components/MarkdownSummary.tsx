import { useState } from "react";
import { FileText, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownSummaryProps {
  markdown: string;
}

const MarkdownSummary = ({ markdown }: MarkdownSummaryProps) => {
  const [copied, setCopied] = useState(false);
  const safeMarkdown = markdown?.trim() ?? "";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-secondary/30">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-primary" />
          <span className="font-medium text-foreground">Markdown 摘要</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="text-muted-foreground hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 mr-1.5" />
              已复制
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 mr-1.5" />
              复制
            </>
          )}
        </Button>
      </div>

      {/* Content */}
      <div className="p-6 max-h-[400px] overflow-y-auto">
        {safeMarkdown ? (
          <article className="prose prose-sm max-w-none text-foreground">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ children, ...props }) => (
                  <a {...props} target="_blank" rel="noreferrer" className="text-accent underline-offset-4">
                    {children}
                  </a>
                ),
              }}
            >
              {safeMarkdown}
            </ReactMarkdown>
          </article>
        ) : (
          <div className="text-sm text-muted-foreground">暂无 Markdown 摘要。</div>
        )}
      </div>
    </div>
  );
};

export default MarkdownSummary;
