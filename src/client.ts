import type {
  AIProvider,
  AltImageClientOptions,
  AltResult,
  BatchResult,
  GenerateAltOptions,
  ProcessHTMLOptions,
} from "./types";
import { OpenAIProvider } from "./providers/openai";
import { GeminiProvider } from "./providers/gemini";
import { resolveImage } from "./utils/image";
import { extractImgTags, setImgAlt } from "./utils/html";

export class AltImageClient {
  private provider: AIProvider;
  private language: string;
  private maxLength: number | undefined;
  private customPrompt: string | undefined;

  constructor(options: AltImageClientOptions) {
    if (!options.apiKey) {
      throw new Error("apiKey is required");
    }

    this.language = options.language ?? "en";
    this.maxLength = options.maxLength;
    this.customPrompt = options.customPrompt;

    switch (options.provider) {
      case "openai":
        this.provider = new OpenAIProvider(options.apiKey, options.model);
        break;
      case "gemini":
        this.provider = new GeminiProvider(options.apiKey, options.model);
        break;
      default:
        throw new Error(
          `Unsupported provider: ${options.provider}. Use "openai" or "gemini".`
        );
    }
  }

  /**
   * Generate alt text for a single image.
   *
   * @param image - URL, file path, data URI, or Buffer
   * @param options - Override default language, maxLength, or prompt
   * @returns The generated alt text string
   */
  async generateAlt(
    image: string | Buffer,
    options?: GenerateAltOptions
  ): Promise<string> {
    const { base64, mimeType } = await resolveImage(image);
    const prompt = this.buildPrompt(options);
    let alt = await this.provider.generateAlt(base64, mimeType, prompt);

    const maxLen = options?.maxLength ?? this.maxLength;
    if (maxLen && alt.length > maxLen) {
      alt = alt.substring(0, maxLen - 3).trimEnd() + "...";
    }

    return alt;
  }

  /**
   * Generate alt text for multiple images in parallel.
   *
   * @param images - Array of URLs, file paths, data URIs, or Buffers
   * @param options - Override default language, maxLength, or prompt
   * @returns Object with results array and errors array
   */
  async generateAltBatch(
    images: (string | Buffer)[],
    options?: GenerateAltOptions
  ): Promise<BatchResult> {
    const results: AltResult[] = [];
    const errors: { src: string; error: Error }[] = [];

    const promises = images.map(async (image) => {
      const src = Buffer.isBuffer(image) ? "[Buffer]" : image;
      try {
        const alt = await this.generateAlt(image, options);
        results.push({ alt, src });
      } catch (err) {
        errors.push({
          src,
          error: err instanceof Error ? err : new Error(String(err)),
        });
      }
    });

    await Promise.all(promises);
    return { results, errors };
  }

  /**
   * Process an HTML string: find <img> tags and generate alt text for them.
   *
   * @param html - HTML string to process
   * @param options - Configure which images to process and generation options
   * @returns The HTML string with alt attributes added/updated
   */
  async processHTML(
    html: string,
    options?: ProcessHTMLOptions
  ): Promise<string> {
    const onlyMissing = options?.onlyMissing ?? true;
    const overrideExisting = options?.overrideExisting ?? false;

    const imgTags = extractImgTags(html);

    let result = html;

    for (const tag of imgTags) {
      const shouldProcess =
        !tag.hasAlt || (overrideExisting && !onlyMissing) || (tag.hasAlt && tag.alt === "");

      if (!shouldProcess && onlyMissing) continue;
      if (tag.hasAlt && !overrideExisting && tag.alt !== "") continue;

      try {
        const alt = await this.generateAlt(tag.src, options);
        result = setImgAlt(result, tag, alt);
      } catch {
        // Skip images that fail — keep existing HTML intact
      }
    }

    return result;
  }

  private buildPrompt(options?: GenerateAltOptions): string {
    const custom = options?.customPrompt ?? this.customPrompt;
    if (custom) return custom;

    const lang = options?.language ?? this.language;
    const maxLen = options?.maxLength ?? this.maxLength;

    let prompt =
      "Generate a concise, descriptive alt text for this image. " +
      "The alt text should be useful for screen readers and accessibility. " +
      "Describe the key visual content without starting with 'Image of' or 'Picture of'. " +
      "Return ONLY the alt text, no quotes, no explanation.";

    if (lang !== "en") {
      prompt += ` Write the alt text in ${lang}.`;
    }

    if (maxLen) {
      prompt += ` Keep it under ${maxLen} characters.`;
    }

    return prompt;
  }
}
