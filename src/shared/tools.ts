import fs from "node:fs";
import type Anthropic from "@anthropic-ai/sdk";

// ----------------------- TOOL DEFINITIONS -----------------------

export const readFileTool: Anthropic.Tool = {
  name: "read_file",
  description: "read a file and return its content",
  input_schema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The path to the file to read.",
      },
    },
    required: ["path"],
  },
};

export const finalReportTool: Anthropic.Tool = {
  name: "final_report",
  description: "generate a final report based on the analysis with an JSON structured schema",
  input_schema: {
    type: "object",
    properties: {
      summary: {
        type: "string",
        description: "A summary of the analysis.",
      },
      issues: {
        type: "string",
        description: "A list of issues found during the analysis.",
      },
      score: {
        type: "number",
        description: "A score representing the quality of the analysis.",
      },
    },
    required: ["summary", "issues", "score"],
  },
};

// ----------------------- HELPERS -----------------------

interface ReadFileInput {
  path: string;
}

function isReadFileInput(input: unknown): input is ReadFileInput {
  return typeof input === "object" && input !== null && "path" in input && typeof input.path === "string";
}

/** Returns the last `tool_use` block of a response, if there is one. */
export function findLastToolUse(content: Anthropic.ContentBlock[]): Anthropic.ToolUseBlock | undefined {
  return content.findLast((block): block is Anthropic.ToolUseBlock => block.type === "tool_use");
}

export function logToolUse(tool: Anthropic.ToolUseBlock): void {
  console.log("Tool used:" + tool.id);
  console.log("Tool name:" + tool.name);
  console.log("Tool args:", tool.input);
}

/** Runs the `read_file` tool requested by Claude and returns the file content. */
export function executeReadFileTool(tool: Anthropic.ToolUseBlock): string {
  logToolUse(tool);

  if (!isReadFileInput(tool.input)) {
    throw new Error("Tool input must include a string path.");
  }

  return fs.readFileSync(tool.input.path, "utf-8");
}
