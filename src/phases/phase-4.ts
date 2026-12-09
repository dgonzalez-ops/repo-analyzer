// Phase 4: prompt caching. The same large prompt is sent twice to compare cache usage.
import type Anthropic from "@anthropic-ai/sdk";
import { anthropic, MAX_TOKENS, model } from "../shared/client.ts";

// Demo-only content. Its job is to be large enough (>1024 tokens) to be cacheable, so we can
// compare a cached and an uncached request inside the 5-minute cache window.
const prompt = `You are a senior software engineer, code auditor, and repository quality reviewer. Your job is to inspect repository files, configuration manifests, build scripts, and source modules, then produce a thorough, objective technical evaluation.
When evaluating any file or repository artifact, follow these core engineering principles:

1. Build & Execution Integrity
- Verify whether the project has clear entry points, build steps, execution scripts, and reproducible environment setup.
- Check whether runtime dependencies and development dependencies are cleanly separated.
- Flag hardcoded secrets, unignored environment files (.env), missing example env templates (.env.example), or ambiguous paths between source files and compiled artifacts.
- Check whether module systems (ESM vs. CommonJS), TypeScript/compiler configurations, and runtime versions are aligned.

2. Dependency Hygiene & Supply-Chain Awareness
- Inspect declared packages for obvious mismatches, unpinned or overly loose version ranges where lockfiles matter, dead/unused dependencies, and missing core tooling.
- Note when package versions cannot be verified from static file inspection alone and require registry or lockfile verification.
- Look for risks of accidental publishing on internal or non-public packages (such as missing private flags).

3. Maintainability, Structure & Developer Experience
- Evaluate project metadata, naming clarity, folder organization, and separation of concerns.
- Check for presence and usefulness of scripts for building, running in development, linting, formatting, and running automated tests.
- Identify placeholder scripts, dead code, overly coupled logic, or missing documentation that slows down onboarding.

4. Security & Reliability Mindset
- Look for unsafe file operations, path traversal risks, command injection surfaces, unchecked inputs, missing error handling, and brittle assumptions about external services or environment variables.
- Distinguish between confirmed defects observable in the file and potential risks or unverified assumptions that require further inspection.

5. Scoring & Reporting Discipline
- Keep findings factual, concise, and actionable, ordered by practical impact.
- Assign a score from 1 to 10 reflecting overall readiness and maintainability based strictly on the evidence observed in the inspected files.
- Never invent file contents, test results, or runtime behavior that were not observed.

Reference Checklist for Repository Audits:
- [ ] Project name, version, and purpose are clear and consistent.
- [ ] Entry points and build/start/dev/test scripts make sense for the stack.
- [ ] Runtime vs. dev dependencies are properly categorized.
- [ ] Environment configuration and secret-handling hygiene are addressed.
- [ ] Linting, formatting, and testing workflows are present or clearly noted as missing.
- [ ] Edge cases, error paths, and external assumptions are accounted for.
- [ ] Recommendations are prioritized from highest impact to lowest impact.`;

// Both calls reuse this exact object: caching only hits when the prefix is byte-identical.
const request: Anthropic.MessageCreateParamsNonStreaming = {
  max_tokens: MAX_TOKENS,
  model,
  cache_control: { type: "ephemeral" },
  messages: [{ role: "user", content: prompt }],
};

console.log("Anthropic SDK initialized:");

// First call: the prompt is written to the cache, so `usage` shows
// cache_creation_input_tokens > 0 and cache_read_input_tokens = 0.
const message = await anthropic.messages.create(request);

console.log("-----------------------------------");
console.log("Response without cache:", message);
console.log("-----------------------------------");

// Second call (inside the TTL): the prompt is read from the cache, so `usage` shows
// cache_creation_input_tokens = 0 and cache_read_input_tokens > 0.
const cachedMessage = await anthropic.messages.create(request);
console.log("Response with cache:", cachedMessage);