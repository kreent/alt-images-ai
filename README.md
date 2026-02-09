# alt-images-ai

Generate accessible alt text for images using AI. Supports **OpenAI** (GPT-4o) and **Google Gemini**.

## Features

- Generate alt text from URLs, local files, base64, or Buffers
- Process HTML documents — automatically add `alt` to `<img>` tags
- Batch processing for multiple images
- Multi-language support
- Configurable max length and custom prompts
- Zero dependencies — uses only Node.js built-in modules
- Full TypeScript support

## Installation

```bash
npm install alt-images-ai
```

## Quick Start

```typescript
import { AltImageClient } from "alt-images-ai";

const client = new AltImageClient({
  provider: "openai", // or "gemini"
  apiKey: "your-api-key",
});

const alt = await client.generateAlt("https://example.com/photo.jpg");
console.log(alt);
// "Golden retriever running across a sunlit meadow"
```

## Usage

### Create a Client

```typescript
import { AltImageClient } from "alt-images-ai";

const client = new AltImageClient({
  provider: "openai",   // "openai" | "gemini"
  apiKey: "sk-...",
  language: "es",        // optional — default: "en"
  maxLength: 125,        // optional — max characters
  model: "gpt-4o",      // optional — override default model
  customPrompt: "...",   // optional — custom AI prompt
});
```

### Generate Alt Text

```typescript
// From a URL
const alt = await client.generateAlt("https://example.com/photo.jpg");

// From a local file
const alt = await client.generateAlt("./images/hero.png");

// From a Buffer
import fs from "fs";
const buffer = fs.readFileSync("photo.jpg");
const alt = await client.generateAlt(buffer);

// With per-call options
const alt = await client.generateAlt("photo.jpg", {
  language: "fr",
  maxLength: 100,
});
```

### Batch Processing

```typescript
const { results, errors } = await client.generateAltBatch([
  "https://example.com/img1.jpg",
  "https://example.com/img2.jpg",
  "./local-image.png",
]);

for (const { src, alt } of results) {
  console.log(`${src} → ${alt}`);
}

for (const { src, error } of errors) {
  console.error(`${src} failed: ${error.message}`);
}
```

### Process HTML

Automatically find `<img>` tags in HTML and add alt text:

```typescript
const html = `
  <div>
    <img src="hero.jpg">
    <img src="team.jpg" alt="">
    <img src="logo.png" alt="Company logo">
  </div>
`;

const result = await client.processHTML(html);
// <img> tags without alt (or with empty alt) now have AI-generated descriptions
```

Options:

```typescript
const result = await client.processHTML(html, {
  onlyMissing: true,       // only process images missing alt (default: true)
  overrideExisting: false,  // replace existing alt values (default: false)
  language: "es",           // override language for this call
});
```

### One-liner (without creating a client)

```typescript
import { generateAlt } from "alt-images-ai";

const alt = await generateAlt("photo.jpg", {
  provider: "openai",
  apiKey: "sk-...",
});
```

## Providers

| Provider | Default Model | Docs |
|----------|--------------|------|
| `openai` | `gpt-4o-mini` | [OpenAI Vision](https://platform.openai.com/docs/guides/vision) |
| `gemini` | `gemini-2.0-flash` | [Gemini API](https://ai.google.dev/docs) |

## API Reference

### `AltImageClient`

#### Constructor: `new AltImageClient(options)`

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `provider` | `"openai" \| "gemini"` | Yes | — | AI provider |
| `apiKey` | `string` | Yes | — | API key |
| `model` | `string` | No | Provider default | Model override |
| `language` | `string` | No | `"en"` | Output language |
| `maxLength` | `number` | No | — | Max characters |
| `customPrompt` | `string` | No | — | Custom prompt |

#### `client.generateAlt(image, options?): Promise<string>`

Generate alt text for a single image.

#### `client.generateAltBatch(images, options?): Promise<BatchResult>`

Generate alt text for multiple images in parallel.

#### `client.processHTML(html, options?): Promise<string>`

Process HTML and add alt text to `<img>` tags.

### `generateAlt(image, options): Promise<string>`

Standalone convenience function (creates a client internally).

## Requirements

- Node.js >= 18

## License

MIT
