// Phase 5: model routing. Small files go to a cheaper, faster model.
import type Anthropic from "@anthropic-ai/sdk";
import { anthropic, MAX_TOKENS, model } from "../shared/client.ts";
import { processFinalReportTool, requestFinalReport } from "../shared/final-report.ts";
import { executeReadFileTool, findLastToolUse, readFileTool } from "../shared/tools.ts";

const prompt = "Analyze the following file: ./package.json";

/** Model used for files shorter than SMALL_FILE_MAX_CHARS. */
const SMALL_FILE_MODEL = "claude-haiku-5-5";
const SMALL_FILE_MAX_CHARS = 1000;

async function processReadFileTool(tool: Anthropic.ToolUseBlock): Promise<Anthropic.Message> {
  const fileContent = executeReadFileTool(tool);

  // Model routing: small files use the cheaper model, the rest use the default model
  const fileModel = fileContent.length < SMALL_FILE_MAX_CHARS ? SMALL_FILE_MODEL : model;
  console.log("Model selected for file content analysis:", fileModel);

  console.log("Sending tool results back to Claude...");
  return requestFinalReport(fileContent, fileModel);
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
