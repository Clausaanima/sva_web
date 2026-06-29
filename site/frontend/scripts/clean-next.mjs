import { rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("..", import.meta.url)));
const nextDir = join(root, ".next");

try {
  rmSync(nextDir, { recursive: true, force: true });
  console.log("Removed .next");
} catch (err) {
  console.error("Failed to remove .next:", err.message);
  process.exit(1);
}
