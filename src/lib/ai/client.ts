import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-opus-5-6";

/** If the main model declines a request, let the API pick another Claude model to answer it. */
export const FALLBACK = { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const };

export const aiIsOn = () => !!process.env.ANTHROPIC_API_KEY;

export const anthropic = () => new Anthropic();
