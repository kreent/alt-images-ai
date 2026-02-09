import * as fs from "fs";
import * as https from "https";
import * as http from "http";
import * as path from "path";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
};

export interface ImageData {
  base64: string;
  mimeType: string;
}

/**
 * Resolves an image input (URL, file path, base64, or Buffer) to base64 + mimeType.
 */
export async function resolveImage(
  input: string | Buffer
): Promise<ImageData> {
  if (Buffer.isBuffer(input)) {
    return {
      base64: input.toString("base64"),
      mimeType: detectMimeFromBuffer(input),
    };
  }

  // Base64 data URI
  if (input.startsWith("data:")) {
    const match = input.match(/^data:(image\/[^;]+);base64,(.+)$/);
    if (!match) {
      throw new Error("Invalid data URI format");
    }
    return { base64: match[2], mimeType: match[1] };
  }

  // URL
  if (input.startsWith("http://") || input.startsWith("https://")) {
    return downloadImage(input);
  }

  // File path
  return readImageFile(input);
}

function readImageFile(filePath: string): ImageData {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const buffer = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mimeType = MIME_TYPES[ext] ?? detectMimeFromBuffer(buffer);

  return {
    base64: buffer.toString("base64"),
    mimeType,
  };
}

function downloadImage(url: string): Promise<ImageData> {
  const client = url.startsWith("https://") ? https : http;

  return new Promise((resolve, reject) => {
    client.get(url, (res) => {
      if (
        res.statusCode &&
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location
      ) {
        downloadImage(res.headers.location).then(resolve, reject);
        return;
      }

      if (res.statusCode && res.statusCode >= 400) {
        reject(new Error(`Failed to download image: HTTP ${res.statusCode}`));
        return;
      }

      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => {
        const buffer = Buffer.concat(chunks);
        const contentType = res.headers["content-type"] ?? "";
        const mimeType = contentType.startsWith("image/")
          ? contentType.split(";")[0]
          : detectMimeFromBuffer(buffer);

        resolve({
          base64: buffer.toString("base64"),
          mimeType,
        });
      });
      res.on("error", reject);
    }).on("error", reject);
  });
}

function detectMimeFromBuffer(buffer: Buffer): string {
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return "image/jpeg";
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  )
    return "image/png";
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46
  )
    return "image/gif";
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46
  )
    return "image/webp";

  return "image/jpeg"; // fallback
}
