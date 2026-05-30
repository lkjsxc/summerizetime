import { createReadStream, existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

const projectRoot = process.cwd();

const staticBase = (relative: string): string =>
  relative.startsWith("web/") || relative.startsWith("shared/") ? "dist" : "public";

const resolvePublicPath = (url = "/"): string | undefined => {
  const pathname = new URL(url, "http://localhost").pathname;
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  const candidate = normalize(join(projectRoot, staticBase(relative), relative));
  return candidate.startsWith(projectRoot) ? candidate : undefined;
};

export const serveStatic = (
  request: IncomingMessage,
  response: ServerResponse,
): boolean => {
  if (request.method !== "GET") return false;

  const filePath = resolvePublicPath(request.url);
  if (!filePath || !existsSync(filePath)) return false;

  response.writeHead(200, {
    "content-type": contentTypes[extname(filePath)] ?? "application/octet-stream",
  });
  createReadStream(filePath).pipe(response);
  return true;
};
