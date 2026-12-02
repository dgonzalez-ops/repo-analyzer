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

// ----------------------- CODE -----------------------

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
  if (tool != null) {
    console.log("Tool used:" + tool.id);
    console.log("Tool name:" + tool.name);
    console.log("Tool args:", tool.input);

    // Checking that the tool input is valid and contains a path
    const input = tool.input;
    if (typeof input !== "object" || input === null ||!("path" in input) ||typeof input.path !== "string") {
      throw new Error("Tool input must include a string path.");
    }

    let tool_results = []
    // Read the file content using the provided path and return it to Claude
    const fileContent = fs.readFileSync(input.path, 'utf-8');

    tool_results.push({
      type: "tool_result",
      tool_use_id: tool.id,
      content: fileContent
    });

    if(tool_results.length > 0) {
      console.log("Sending tool results back to Claude...");
      response = await anthropic.messages.create({
        max_tokens: 2048,
        model: model,
        messages: [{ role: "user", content: "Content of the file to analyze: " + fileContent }],
        tools: readFileTool,
      });
    }
  }
} 

console.log("-----------------------------------");
console.log("Final response from Anthropic API:", response);