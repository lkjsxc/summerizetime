import { createServer } from "node:http";
import { readConfig } from "./config.js";
import { createGeminiSummarizer } from "./gemini.js";
import { createHandler } from "./router.js";

const config = readConfig();
const handler = createHandler(config, createGeminiSummarizer(config));
const server = createServer((request, response) => {
  void handler(request, response);
});

server.listen(config.port, () => {
  console.log(`non-silence-summerizer listening on http://localhost:${config.port}`);
});
