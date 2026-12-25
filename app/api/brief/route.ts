import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const sourcePath = fileURLToPath(new URL("../../../ai-brief.json", import.meta.url));
const allowedLine = /^[-*\u2022]\s+(Monday's close:|Flows:|Macro headwinds:|Global cues:|Calendar:)/i;

type PublicBrief = {
  generated_at?: string;
  provider: string;
  model?: string;
  ai_generated: boolean;
  sample: boolean;
  text: string;
};

export function sanitizeBrief(source: unknown): PublicBrief {
  const data = source && typeof source === "object" && !Array.isArray(source)
    ? source as Record<string, unknown>
    : {};
  const lines = typeof data.text === "string" ? data.text.split(/\r?\n/) : [];
  const text = lines
    .map((line) => line.trim())
    .filter((line) => allowedLine.test(line))
    .map((line) => line
      .replace(/^[-*\u2022]\s+/, "")
      .replace(/^Macro headwinds:/i, "Macro indicators:")
      .replace(/Breadth was weak \(([^)]+)\)/i, "Breadth: $1"))
    .map((line) => `- ${line}`)
    .join("\n");
  const result: PublicBrief = {
    provider: typeof data.provider === "string" ? data.provider.slice(0, 80) : "user-supplied",
    ai_generated: data.ai_generated === true,
    sample: data.sample === true,
    text,
  };
  if (typeof data.generated_at === "string") result.generated_at = data.generated_at.slice(0, 80);
  if (typeof data.model === "string") result.model = data.model.slice(0, 100);
  return result;
}

export async function GET(): Promise<Response> {
  try {
    const source = JSON.parse(await readFile(sourcePath, "utf8")) as unknown;
    return Response.json(sanitizeBrief(source), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return Response.json(
        { status: "unconfigured", warning: "No user-provided snapshot is configured." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    console.error("Could not read the configured market brief:", error);
    return Response.json(
      { error: "Market brief is unavailable." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
