import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const docs = join(process.cwd(), "docs");

const directories = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? [path, ...directories(path)] : [];
  });

const failures = [];

for (const dir of [docs, ...directories(docs)]) {
  const entries = readdirSync(dir);
  const readmes = entries.filter((entry) => entry === "README.md");
  const children = entries.filter((entry) => entry !== "README.md");

  if (readmes.length !== 1) failures.push(`${dir}: expected exactly one README.md`);
  if (children.length < 2) failures.push(`${dir}: expected at least two child entries`);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
