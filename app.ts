import { Anthropic } from "@anthropic-ai/sdk";
import fs from 'fs';
import 'dotenv/config';

// ----------------------- CONSTANTS -----------------------

const apiKey = process.env.CLAUDE_API_KEY;
const model = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
const prompt = "Analyze the following file: ./package.json";
const anthropic = new Anthropic({
    apiKey: apiKey
});

// ----------------------- TOOLS -----------------------

const readFileTool: Anthropic.Tool[] = [
  {
    name: "read_file",
    description: "read a file and return its content",
    input_schema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "The path to the file to read."
        }
      },
      required: ["path"]
    }
  }
];

const finalReportTool: Anthropic.Tool[] = [
  {
    name: "final_report",
    description: "generate a final report based on the analysis with an JSON structured schema",
    input_schema: {
      type: "object",
      properties: {
        summary: {
          type: "string",
          description: "A summary of the analysis."
        },
        issues: {
          type: "string",
          description: "A list of issues found during the analysis.",
        },
        score: {
          type: "number",
          description: "A score representing the quality of the analysis."
        }
      },
      required: ["summary", "issues", "score"]
    }
  }
]; 

// ----------------------- FUNCTIONS   -----------------------

async function processReadFileTool(tool: Anthropic.ToolUseBlock) {
  console.log("Tool used:" + tool.id);
  console.log("Tool name:" + tool.name);
  console.log("Tool args:", tool.input);

  // Checking that the tool input is valid and contains a path
  const input = tool.input;
  if (typeof input !== "object" || input === null || !("path" in input) || typeof input.path !== "string") {
    throw new Error("Tool input must include a string path.");
  }

  let tool_results = [];
  // Read the file content using the provided path and return it to Claude
  const fileContent = fs.readFileSync(input.path, "utf-8");
  // PHASE 4: MODEL ROUTING: If the file content is small, use a smaller model to save tokens, otherwise use the default model.
  let fileModel = fileContent.length < 1000 ? "claude-haiku-5-5" : model;
  tool_results.push({
    type: "tool_result",
    tool_use_id: tool.id,
    content: fileContent
  });
  console.log("Model selected for file content analysis:", fileModel);
  if (tool_results.length > 0) {
    console.log("Sending tool results back to Claude...");
    return await anthropic.messages.create({
      max_tokens: 2048,
      model: fileModel,
      messages: [{ role: "user", content: "Content of the file to analyze: " + fileContent + "\n\nPlease analyze the content and provide a final report." }],
      tools: finalReportTool,
      tool_choice: { type: "auto", disable_parallel_tool_use: true },
    });
  }

  return null;
}

async function processFinalReportTool(tool: Anthropic.ToolUseBlock) {
  console.log("Tool used:" + tool.id);
  console.log("Tool name:" + tool.name);
  console.log("Tool args:", tool.input);

  const input = tool.input;
  if (typeof input !== "object" || input === null || !("summary" in input) || !("issues" in input) || !("score" in input)) {
    throw new Error("Tool input must include summary, issues, and score.");
  }
  let tool_results = [];
  tool_results.push({
    type: "tool_result",
    tool_use_id: tool.id,
    content: {
      summary: input.summary,
      issues: input.issues,
      score: input.score
    }
  });

  if (tool_results.length > 0) {
    console.log("Sending final report back to Claude...");
    let result = await anthropic.messages.create({
      max_tokens: 2048,
      model: model,
      messages: [{ role: "user", content: "Final report generated: " + JSON.stringify(tool_results) }],
    });
    console.log("Final report sent back to Claude:", result);
    return result;

  }
  return null;
}

// ----------------------- MAIN CODE -----------------------

console.log("Anthropic SDK initialized:");

const message = await anthropic.messages.create({
  max_tokens: 2048,
  model: model,
  messages: [{ role: "user", content: prompt}],
  tools: readFileTool,
});
let response = null;

// Check if the response indicates that a tool was needed and used, and if so, process the tool usage
if (message.stop_reason === "tool_use") {
  let tool = null;
  for (let content of message.content) {
    if (content.type === "tool_use") {
      tool = content;
    }
  }
  if (tool != null && tool.name === "read_file") {
    response = await processReadFileTool(tool);
    if (response && response.stop_reason === "tool_use") {
      for (let content of response.content) {
        if (content.type === "tool_use" && content.name === "final_report") {
          response = await processFinalReportTool(content);
        }
      }
    }
  }
}

// console.log("-----------------------------------");
// if (response) {
//   console.log("Final response from Anthropic API:", response);
// } else {
//   console.log("No tool usage detected or no response generated.");
// }