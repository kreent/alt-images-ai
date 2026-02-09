import * as https from "https";
import type { AIProvider } from "../types";

export class OpenAIProvider implements AIProvider {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.apiKey = apiKey;
    this.model = model ?? "gpt-4o-mini";
  }

  async generateAlt(
    imageBase64: string,
    mimeType: string,
    prompt: string
  ): Promise<string> {
    const body = JSON.stringify({
      model: this.model,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      max_tokens: 300,
    });

    const response = await this.request(body);
    const data = JSON.parse(response);

    if (data.error) {
      throw new Error(`OpenAI API error: ${data.error.message}`);
    }

    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error("OpenAI returned an empty response");
    }

    return text.trim();
  }

  private request(body: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const req = https.request(
        {
          hostname: "api.openai.com",
          path: "/v1/chat/completions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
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
