// Phase 3: structured output through the `final_report` tool.
import type Anthropic from "@anthropic-ai/sdk";
import { anthropic, MAX_TOKENS, model } from "../shared/client.ts";
import { processFinalReportTool, requestFinalReport } from "../shared/final-report.ts";
import { executeReadFileTool, findLastToolUse, readFileTool } from "../shared/tools.ts";

const prompt = "Analyze the following file: ./package.json";

async function processReadFileTool(tool: Anthropic.ToolUseBlock): Promise<Anthropic.Message> {
  const fileContent = executeReadFileTool(tool);

  console.log("Sending tool results back to Claude...");
  return requestFinalReport(fileContent, model);
}

// ----------------------- MAIN -----------------------

console.log("Anthropic SDK initialized:");

const message = await anthropic.messages.create({
  max_tokens: MAX_TOKENS,
  model,
  messages: [{ role: "user", content: prompt }],
  tools: [readFileTool],
});

// read_file -> final_report: each step runs only if Claude asked for the matching tool
if (message.stop_reason === "tool_use") {
  const tool = findLastToolUse(message.content);
  if (tool?.name === "read_file") {
    const analysis = await processReadFileTool(tool);
    if (analysis.stop_reason === "tool_use") {
      for (const block of analysis.content) {
        if (block.type === "tool_use" && block.name === "final_report") {
          await processFinalReportTool(block);
        }
      }
    }
  }
}
