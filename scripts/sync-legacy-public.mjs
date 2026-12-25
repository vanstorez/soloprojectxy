import { mkdir, copyFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const destination = resolve(root, "public", "legacy");
const files = [
  "index.html",
  "disclaimer.html",
  "terms.html",
  "privacy.html",
  "sw.js",
];

await mkdir(destination, { recursive: true });
for (const name of files) {
  await copyFile(resolve(root, name), resolve(destination, name));
}
