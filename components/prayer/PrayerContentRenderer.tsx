"use client";

import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import type { PrayerContentFormat } from "@/lib/cms/types";

export function PrayerContentRenderer({
  format,
  content,
  gdriveUrl,
}: {
  format: PrayerContentFormat;
  content: string | null;
  gdriveUrl?: string | null;
}) {
  if (format === "gdrive_link" && gdriveUrl) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-warm-sand/50 p-5 space-y-3">
        <p className="font-body text-body-sm text-on-surface-muted">
          This prayer is hosted on Google Drive.
        </p>
        <a
          href={gdriveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-primary text-on-primary px-4 py-2.5 font-label text-label-xs uppercase hover:bg-on-secondary transition-colors"
        >
          <span>Open Prayer Document</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    );
  }

  if (format === "plain_text") {
    return (
      <div className="font-body text-body-sm text-on-surface whitespace-pre-line leading-relaxed">
        {content}
      </div>
    );
  }

  return (
    <div className="space-y-3 font-body text-body-sm text-on-surface leading-relaxed [&_h1]:font-display [&_h1]:text-2xl [&_h2]:font-display [&_h2]:text-xl [&_h3]:font-title [&_h3]:text-lg [&_blockquote]:border-l-2 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_a]:text-primary">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
        {content ?? ""}
      </ReactMarkdown>
      {gdriveUrl && (
        <div className="pt-2">
          <a
            href={gdriveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-label text-label-xs uppercase text-primary underline underline-offset-4"
          >
            <span>Reference PDF / Drive Link</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      )}
    </div>
  );
}
