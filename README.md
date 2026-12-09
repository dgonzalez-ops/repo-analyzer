# repo-analyzer

A hands-on CLI learning project built with TypeScript and the official Anthropic SDK (`@anthropic-ai/sdk`) to prepare for the **Claude Developer Professional** certification.

## Why This Project Exists

Daily usage of AI coding assistants in an IDE (such as GitHub Copilot with custom instructions, prompts, and agents) builds strong intuition from a *consumer* perspective, but abstracts away the underlying API mechanics. 

The Anthropic developer certification focuses heavily on how engineers build production integrations directly on top of the Claude API—handling message lifecycles, tool execution loops, structured output enforcement, token/cost optimization via prompt caching, model routing, and the Model Context Protocol (MCP).

Rather than building a UI-heavy application, `repo-analyzer` uses a realistic, lightweight scenario—inspecting and auditing local repository files—as a practical sandbox to implement and observe raw API behavior, token usage metrics, and multi-turn agentic loops directly in the terminal.

---

## Learning Roadmap & Implementation Phases

### Phase 1: SDK Setup & Core Messages API
- **Goal:** Establish a clean TypeScript environment with `@anthropic-ai/sdk` and inspect raw API responses.
- **What it covers:** Environment configuration (`dotenv`), basic `messages.create` calls, streaming responses, understanding `stop_reason` values (e.g., `end_turn`, `max_tokens`), and inspecting the `usage` object (`input_tokens`, `output_tokens`, `thinking_tokens`).

### Phase 2: Manual Tool Calling Loop (`tool_use` & `tool_result`)
- **Goal:** Understand how Claude interacts with external local systems without built-in file access.
- **What it covers:** Defining JSON Schema tool contracts (`read_file`), intercepting `stop_reason === "tool_use"`, extracting `tool_use_id` and arguments, executing local Node.js `fs` operations, and appending `tool_result` blocks back into the conversation history to complete the reasoning cycle.

### Phase 3: Strict Structured Outputs with `tool_choice`
- **Goal:** Guarantee deterministic, schema-validated JSON output without conversational filler.
- **What it covers:** Defining an output-shaping tool (`final_report` with fields like `summary`, `issues`, and `score`) and forcing tool invocation via `tool_choice` so Claude populates the structured payload directly in `block.input`.

### Phase 4: Cost & Latency Optimization with Prompt Caching
- **Goal:** Implement ephemeral context caching and verify token savings across consecutive requests.
- **What it covers:** Structuring a large system prompt (>1,024+ tokens depending on model threshold) containing repository auditing rules, attaching `cache_control: { type: "ephemeral" }`, and comparing `cache_creation_input_tokens` vs. `cache_read_input_tokens` within the cache TTL window.

### Phase 5: Dynamic Model Routing
- **Goal:** Balance latency, cost, and reasoning depth based on task complexity.
- **What it covers:** Building a lightweight routing layer that dispatches fast classification or validation tasks to a low-latency model (Haiku) while escalating deep code and architecture reviews to a higher-capability model (Sonnet).

### Phase 6: Model Context Protocol (MCP) Integration
- **Goal:** Transition from hardcoded local tool definitions to standardized client-server tool discovery.
- **What it covers:** Using `@modelcontextprotocol/sdk` to connect the CLI as an MCP Client to an MCP Server (e.g., Filesystem or custom local server), dynamically discovering tools via `listTools`, mapping them to Anthropic's tool format, and executing tool calls over MCP.

---

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Language:** TypeScript (`tsx` for local execution)
- **AI SDK:** `@anthropic-ai/sdk`
- **Protocol (Phase 6):** `@modelcontextprotocol/sdk`
- **Config:** `dotenv`

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install