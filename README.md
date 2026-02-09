# alt-images-ai

[![npm version](https://img.shields.io/npm/v/alt-images-ai)](https://www.npmjs.com/package/alt-images-ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)

Generate accessible alt text for images using AI. Supports **OpenAI** (GPT-4o) and **Google Gemini**.

Zero runtime dependencies — uses only Node.js built-in modules. Full TypeScript support.

## Features

- **Multiple AI providers** — OpenAI and Google Gemini out of the box
- **Flexible image input** — URLs, local files, base64 data URIs, or Buffers
- **HTML processing** — Automatically scan and add `alt` attributes to `<img>` tags
- **Batch processing** — Generate alt text for multiple images in parallel
- **Multi-language** — Generate descriptions in any language
- **Configurable** — Custom prompts, max length, model selection
- **TypeScript** — Full type definitions included
- **Lightweight** — Zero runtime dependencies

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
  provider: "openai",    // "openai" | "gemini"
  apiKey: "sk-...",
  language: "es",         // optional — default: "en"
  maxLength: 125,         // optional — max characters for alt text
  model: "gpt-4o",       // optional — override default model
  customPrompt: "...",    // optional — fully custom AI prompt
});
```

### Generate Alt Text for a Single Image

```typescript
// From a URL
const alt = await client.generateAlt("https://example.com/photo.jpg");

// From a local file
const alt = await client.generateAlt("./images/hero.png");

// From a Buffer
import fs from "fs";
const buffer = fs.readFileSync("photo.jpg");
const alt = await client.generateAlt(buffer);

// With per-call overrides
const alt = await client.generateAlt("photo.jpg", {
  language: "fr",
  maxLength: 100,
});
```

### Batch Processing

Process multiple images in parallel. Failed images are collected in the `errors` array without stopping the rest.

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

Scan an HTML string, find `<img>` tags missing alt text, and automatically generate it:

```typescript
const html = `
  <div>
    <img src="hero.jpg">
    <img src="team.jpg" alt="">
    <img src="logo.png" alt="Company logo">
  </div>
`;

const result = await client.processHTML(html);
// hero.jpg  → gets AI-generated alt
// team.jpg  → gets AI-generated alt (empty alt counts as missing)
// logo.png  → left unchanged (already has alt text)
```

#### HTML Processing Options

```typescript
const result = await client.processHTML(html, {
  onlyMissing: true,        // only process images without alt (default: true)
  overrideExisting: false,   // replace existing alt values (default: false)
  language: "es",            // override language for this call
});
```

### One-liner

Generate alt text without creating a client first:

```typescript
import { generateAlt } from "alt-images-ai";

const alt = await generateAlt("photo.jpg", {
  provider: "openai",
  apiKey: "sk-...",
});
```

## Providers

| Provider | Default Model    | Documentation                                                  |
| -------- | ---------------- | -------------------------------------------------------------- |
| `openai` | `gpt-4o-mini`   | [OpenAI Vision](https://platform.openai.com/docs/guides/vision) |
| `gemini` | `gemini-2.0-flash` | [Google Gemini](https://ai.google.dev/docs)                  |

## API Reference

### `new AltImageClient(options)`

| Option         | Type                     | Required | Default          | Description                        |
| -------------- | ------------------------ | -------- | ---------------- | ---------------------------------- |
| `provider`     | `"openai" \| "gemini"`   | Yes      | —                | AI provider to use                 |
| `apiKey`       | `string`                 | Yes      | —                | API key for the provider           |
| `model`        | `string`                 | No       | Provider default | Override the default model         |
| `language`     | `string`                 | No       | `"en"`           | Language for generated alt text    |
| `maxLength`    | `number`                 | No       | —                | Maximum character length           |
| `customPrompt` | `string`                 | No       | —                | Fully custom prompt for the AI     |

### `client.generateAlt(image, options?): Promise<string>`

Generate alt text for a single image. Accepts a URL, file path, data URI, or Buffer.

### `client.generateAltBatch(images, options?): Promise<BatchResult>`

Generate alt text for multiple images in parallel. Returns `{ results, errors }`.

### `client.processHTML(html, options?): Promise<string>`

Parse HTML, find `<img>` tags, and add AI-generated alt attributes. Returns the modified HTML string.

### `generateAlt(image, options): Promise<string>`

Standalone function that creates a client internally — useful for one-off calls.

## Requirements

- Node.js >= 18
- An API key from [OpenAI](https://platform.openai.com/api-keys) or [Google AI Studio](https://aistudio.google.com/apikey)

## License

MIT
