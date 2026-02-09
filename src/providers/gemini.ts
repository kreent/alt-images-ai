import * as https from "https";
import type { AIProvider } from "../types";

export class GeminiProvider implements AIProvider {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.apiKey = apiKey;
    this.model = model ?? "gemini-2.0-flash";
  }

  async generateAlt(
    imageBase64: string,
    mimeType: string,
    prompt: string
  ): Promise<string> {
    const body = JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        maxOutputTokens: 300,
      },
    });

    const response = await this.request(body);
    const data = JSON.parse(response);

    if (data.error) {
      throw new Error(`Gemini API error: ${data.error.message}`);
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini returned an empty response");
    }

    return text.trim();
  }

  private request(body: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const req = https.request(
        {
          hostname: "generativelanguage.googleapis.com",
          path: `/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        },
        (res) => {
          let data = "";
          res.on("data", (chunk: Buffer) => {
            data += chunk.toString();
          });
          res.on("end", () => resolve(data));
        }
      );

      req.on("error", reject);
      req.write(body);
      req.end();
    });
  }
}
