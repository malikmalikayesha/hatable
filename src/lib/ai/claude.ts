import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { config } from "../config";
import type { PageSnapshot } from "../capture";
import type { Fingerprints } from "../fingerprints";
import { UserFacingError } from "../url";
import { REPORT_SYSTEM, ROAST_SYSTEM, firstPassContext, pageContext, previousRoastContext } from "./prompts";
import { ReportSchema, RoastSchema, tidyReport, tidyRoast, type ReportResult, type RoastResult } from "./schemas";
import { mockReport, mockRoast } from "./mock";

let client: Anthropic | null = null;
// Keys that aren't scoped to a workspace must name one on every request.
const anthropic = () =>
  (client ??= new Anthropic(
    process.env.ANTHROPIC_WORKSPACE_ID
      ? { defaultHeaders: { "anthropic-workspace-id": process.env.ANTHROPIC_WORKSPACE_ID } }
      : {},
  ));

function image(buffer: Buffer): Anthropic.ImageBlockParam {
  return { type: "image", source: { type: "base64", media_type: "image/jpeg", data: buffer.toString("base64") } };
}

/** Free roast: Claude Haiku, fast and cheap, structured output. */
export async function generateRoast(
  snapshot: PageSnapshot,
  fingerprints: Fingerprints,
  previous?: RoastResult | null,
): Promise<RoastResult> {
  if (config.ai.mode === "mock") return mockRoast(snapshot, fingerprints);

  const content: Anthropic.ContentBlockParam[] = [];
  if (snapshot.desktopShot) content.push(image(snapshot.desktopShot));
  content.push({
    type: "text",
    text: `${snapshot.desktopShot ? "Above: the page above the fold on a 1440px desktop." : "No screenshot was available."}\n\n${pageContext(snapshot, fingerprints)}${previous ? `\n\n${previousRoastContext(previous)}` : ""}\n\nRoast it.`,
  });

  try {
    const response = await anthropic().messages.parse({
      model: config.ai.roastModel,
      max_tokens: 8000,
      system: [{ type: "text", text: ROAST_SYSTEM, cache_control: { type: "ephemeral" } }],
      output_config: { effort: config.ai.roastEffort, format: zodOutputFormat(RoastSchema) },
      messages: [{ role: "user", content }],
    });
    if (response.stop_reason === "refusal") {
      throw new UserFacingError("Our roaster declined this one. Try a different page.", 422);
    }
    if (!response.parsed_output) throw new Error(`roast came back unparsed (stop_reason=${response.stop_reason})`);
    return tidyRoast(response.parsed_output);
  } catch (err) {
    throw translateError(err);
  }
}

/** Paid report: Claude Opus at high effort. Streams because it can run for a minute or two. */
export async function generateReport(
  snapshot: PageSnapshot,
  fingerprints: Fingerprints,
  firstPass: RoastResult,
): Promise<ReportResult> {
  if (config.ai.mode === "mock") return mockReport(snapshot, firstPass);

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (snapshot.desktopShot) {
    content.push(image(snapshot.desktopShot), { type: "text", text: "Above: desktop, 1440px, above the fold." });
  }
  if (snapshot.mobileShot) {
    content.push(image(snapshot.mobileShot), { type: "text", text: "Above: mobile, 390px, above the fold." });
  }
  content.push({
    type: "text",
    text: `${pageContext(snapshot, fingerprints)}\n\n${firstPassContext(firstPass)}\n\nWrite the full report.`,
  });

  try {
    const stream = anthropic().beta.messages.stream({
      model: config.ai.reportModel,
      max_tokens: 32000,
      // If Opus declines on a safety classifier, the API re-runs on Anthropic's recommended fallback.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: REPORT_SYSTEM,
      output_config: { effort: config.ai.reportEffort, format: zodOutputFormat(ReportSchema) },
      messages: [{ role: "user", content }],
    });
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      throw new UserFacingError("The reviewer declined to write this report. You won't be charged twice; contact us.", 422);
    }
    if (message.stop_reason === "max_tokens") throw new Error("report hit max_tokens");
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    return tidyReport(ReportSchema.parse(JSON.parse(text)));
  } catch (err) {
    throw translateError(err);
  }
}

function translateError(err: unknown): Error {
  if (err instanceof UserFacingError) return err;
  if (err instanceof Anthropic.RateLimitError || err instanceof Anthropic.InternalServerError) {
    return new UserFacingError("Our roaster is overwhelmed right now. Try again in a minute.", 503);
  }
  if (err instanceof Anthropic.AuthenticationError) {
    console.error("[ai] Anthropic authentication failed: check ANTHROPIC_API_KEY");
    return new UserFacingError("The roaster is misconfigured. We've been notified.", 500);
  }
  if (err instanceof Anthropic.APIError) {
    console.error(`[ai] API error ${err.status}:`, err.message);
    return new UserFacingError("The roaster tripped over something. Try again.", 502);
  }
  console.error("[ai]", err);
  return err instanceof Error ? err : new Error(String(err));
}
