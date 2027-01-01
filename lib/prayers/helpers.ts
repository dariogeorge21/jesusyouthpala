import type { PrayerRecord } from "@/lib/cms/types";

export interface GoogleDriveLinks {
  fileId: string | null;
  viewUrl: string;
  previewUrl: string | null;
  downloadUrl: string | null;
}

/**
 * Extracts a Google Drive file ID from common share/view/doc URL formats.
 */
export function extractGoogleDriveId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (
      !host.includes("drive.google.com") &&
      !host.includes("docs.google.com")
    ) {
      return null;
    }

    const fileMatch = parsed.pathname.match(
      /\/(?:file|document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]{10,})/
    );
    if (fileMatch?.[1]) return fileMatch[1];

    const idParam = parsed.searchParams.get("id");
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
      return idParam;
    }

    return null;
  } catch {
    return null;
  }
}

export function getGoogleDriveLinks(rawUrl: string): GoogleDriveLinks {
  const fileId = extractGoogleDriveId(rawUrl);
  if (!fileId) {
    return {
      fileId: null,
      viewUrl: rawUrl,
      previewUrl: null,
      downloadUrl: null,
    };
  }

  return {
    fileId,
    viewUrl: `https://drive.google.com/file/d/${fileId}/view`,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
  };
}

/**
 * Converts Markdown or plain text prayer content into clean readable plain text
 * suitable for clipboard copying and `.txt` downloads.
 */
export function stripMarkdownToPlainText(markdown: string): string {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/```[a-zA-Z0-9_-]*\n?/, "").replace(/```$/, "")
    )
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function prayerToPlainText(prayer: PrayerRecord): string {
  const parts: string[] = [prayer.prayer_name.toUpperCase()];

  if (prayer.excerpt?.trim()) {
    parts.push("", prayer.excerpt.trim());
  }

  if (prayer.prayer_content?.trim()) {
    const body =
      prayer.content_format === "markdown"
        ? stripMarkdownToPlainText(prayer.prayer_content)
        : prayer.prayer_content.trim();
    if (body) {
      parts.push("", body);
    }
  }

  if (prayer.gdrive_url?.trim()) {
    parts.push("", `Document Link: ${prayer.gdrive_url.trim()}`);
  }

  parts.push("", "— Jesus Youth Pala");
  return parts.join("\n");
}

export function downloadTextFile(slug: string, content: string): void {
  if (typeof window === "undefined") return;
  const safeName =
    slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "prayer";
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getPrayerWordCount(prayer: PrayerRecord): number {
  const text = `${prayer.excerpt ?? ""} ${prayer.prayer_content ?? ""}`.trim();
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export function getReadingMinutes(wordCount: number): number {
  if (wordCount <= 0) return 1;
  return Math.max(1, Math.round(wordCount / 180));
}
