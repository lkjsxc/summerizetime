import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const ignored = new Set([".git", "node_modules", "dist"]);
const sourceExtensions = new Set([".ts", ".js", ".css", ".html", ".json"]);
const exemptFiles = new Set(["LICENSE", "package-lock.json"]);

const extension = (path) => path.slice(path.lastIndexOf("."));

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    if (ignored.has(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const countLines = (path) =>
  statSync(path).size === 0 ? 0 : readFileSync(path, "utf8").split("\n").length;

const failures = [];

for (const path of walk(root)) {
  const relative = path.slice(root.length + 1);
  if (exemptFiles.has(relative)) continue;

  const limit = extension(path) === ".md" ? 300 : sourceExtensions.has(extension(path)) ? 200 : undefined;
  if (!limit) continue;

  const lines = countLines(path);
  if (lines > limit) failures.push(`${relative}: ${lines} lines > ${limit}`);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
