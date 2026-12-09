// Phase 1 & 2: basic Messages API call + manual `read_file` tool handling.
import type Anthropic from "@anthropic-ai/sdk";
import { anthropic, MAX_TOKENS, model } from "../shared/client.ts";
import { executeReadFileTool, findLastToolUse, readFileTool } from "../shared/tools.ts";

const prompt = "Analyze the following file: ./package.json";

console.log("Anthropic SDK initialized:");

const message = await anthropic.messages.create({
  max_tokens: MAX_TOKENS,
  model,
  messages: [{ role: "user", content: prompt }],
  tools: [readFileTool],
});

let response: Anthropic.Message | null = null;

// If Claude asked for a tool, run it and send the file content back
if (message.stop_reason === "tool_use") {
  const tool = findLastToolUse(message.content);
  if (tool) {
    const fileContent = executeReadFileTool(tool);

    console.log("Sending tool results back to Claude...");
    response = await anthropic.messages.create({
      max_tokens: MAX_TOKENS,
      model,
      messages: [{ role: "user", content: "Content of the file to analyze: " + fileContent }],
      tools: [readFileTool],
    });
  }
}

console.log("-----------------------------------");
console.log("Final response from Anthropic API:", response);
