import type Anthropic from "@anthropic-ai/sdk";
import { anthropic, MAX_TOKENS, model } from "./client.ts";
import { finalReportTool, logToolUse } from "./tools.ts";

interface FinalReportInput {
  summary: unknown;
  issues: unknown;
  score: unknown;
}

function isFinalReportInput(input: unknown): input is FinalReportInput {
  return typeof input === "object" && input !== null && "summary" in input && "issues" in input && "score" in input;
}

/** Sends the file content to Claude and offers it the `final_report` tool. */
export function requestFinalReport(fileContent: string, modelId: string): Promise<Anthropic.Message> {
  return anthropic.messages.create({
    max_tokens: MAX_TOKENS,
    model: modelId,
    messages: [
      {
        role: "user",
        content:
          "Content of the file to analyze: " + fileContent + "\n\nPlease analyze the content and provide a final report.",
      },
    ],
    tools: [finalReportTool],
    tool_choice: { type: "auto", disable_parallel_tool_use: true },
  });
}

/** Handles the `final_report` tool call: sends the report back to Claude and logs the answer. */
export async function processFinalReportTool(tool: Anthropic.ToolUseBlock): Promise<Anthropic.Message> {
  logToolUse(tool);

  const input = tool.input;
  if (!isFinalReportInput(input)) {
    throw new Error("Tool input must include summary, issues, and score.");
  }

  const toolResults = [
    {
      type: "tool_result",
      tool_use_id: tool.id,
      content: {
        summary: input.summary,
        issues: input.issues,
        score: input.score,
      },
    },
  ];

  console.log("Sending final report back to Claude...");
  const result = await anthropic.messages.create({
    max_tokens: MAX_TOKENS,
    model,
    messages: [{ role: "user", content: "Final report generated: " + JSON.stringify(toolResults) }],
  });
  console.log("Final report sent back to Claude:", result);
  return result;
}
