import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";

/** Default model for every phase. Override it with CLAUDE_MODEL in `.env`. */
export const model = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";

/** Output token cap shared by every request in this project. */
export const MAX_TOKENS = 2048;

export const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY,
});
