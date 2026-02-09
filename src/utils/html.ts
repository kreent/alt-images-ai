export interface ImgTag {
  /** Full match of the <img> tag */
  fullMatch: string;
  /** Value of the src attribute */
  src: string;
  /** Value of the alt attribute (undefined if missing) */
  alt: string | undefined;
  /** Whether the tag has an alt attribute at all */
  hasAlt: boolean;
}

const IMG_REGEX = /<img\s[^>]*?>/gi;
const SRC_REGEX = /src\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/i;
const ALT_REGEX = /alt\s*=\s*(?:"([^"]*)"|'([^']*)')/i;

/**
 * Extract all <img> tags from an HTML string.
 */
export function extractImgTags(html: string): ImgTag[] {
  const tags: ImgTag[] = [];
  let match: RegExpExecArray | null;

  while ((match = IMG_REGEX.exec(html)) !== null) {
    const fullMatch = match[0];
    const srcMatch = SRC_REGEX.exec(fullMatch);
    const altMatch = ALT_REGEX.exec(fullMatch);

    const src = srcMatch
      ? srcMatch[1] ?? srcMatch[2] ?? srcMatch[3] ?? ""
      : "";

    const hasAlt = altMatch !== null;
    const alt = hasAlt
      ? altMatch[1] ?? altMatch[2] ?? ""
      : undefined;

    if (src) {
      tags.push({ fullMatch, src, alt, hasAlt });
    }
  }

  return tags;
}

/**
 * Replace an <img> tag's alt attribute in HTML, or add one if missing.
 */
export function setImgAlt(
  html: string,
  imgTag: ImgTag,
  altText: string
): string {
  const escaped = escapeAttrValue(altText);

  let newTag: string;
  if (imgTag.hasAlt) {
    // Replace existing alt attribute
    newTag = imgTag.fullMatch.replace(ALT_REGEX, `alt="${escaped}"`);
  } else {
    // Add alt attribute after <img
    newTag = imgTag.fullMatch.replace(/^<img/i, `<img alt="${escaped}"`);
  }

  return html.replace(imgTag.fullMatch, newTag);
}

function escapeAttrValue(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
