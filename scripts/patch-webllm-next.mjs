import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

// Upstream WebLLM documents this cleanup for Next.js builds because its bundled
// entry contains Node-only require() expressions that Next's browser graph parses.
const require = createRequire(import.meta.url);
let entry;
try {
  entry = require.resolve("@mlc-ai/web-llm");
} catch {
  console.warn("[HitBoy AI Lab] WebLLM package not found; skipping Next.js compatibility patch.");
  process.exit(0);
}
const directory = dirname(entry);
const candidates = [entry, join(directory, "index.js")];
const file = candidates.find(candidate => existsSync(candidate));
if (!file) {
  console.warn("[HitBoy AI Lab] Could not locate WebLLM bundle; skipping compatibility patch.");
  process.exit(0);
}

let source = readFileSync(file, "utf8");
const original = source;
source = source
  .replaceAll("const{createRequire:createRequire}=await import('module');", "")
  .replace(/const scriptDirectory = require\(["']url["']\)\.fileURLToPath\(new URL\(["']\.\/["'],\s*import\.meta\.url\)\);/g, 'const scriptDirectory = "./";')
  .replace(/require\(["']url["']\)\.fileURLToPath\(new URL\(["']\.\/["'],\s*import\.meta\.url\)\)/g, '"./"')
  .replaceAll("new (require('u' + 'rl').URL)('file:' + __filename).href", '"MLC_DUMMY_PATH"')
  .replaceAll("require('u' + 'rl').pathToFileURL(__filename).href", '"MLC_DUMMY_PATH"')
  .replace(/import (require\$\$\d+) from 'perf_hooks';/g, 'const $1 = "MLC_DUMMY_REQUIRE_VAR";')
  .replace(/import (require\$\$\d+) from 'ws';/g, 'const $1 = "MLC_DUMMY_REQUIRE_VAR";')
  .replaceAll('require("perf_hooks")', '"MLC_DUMMY_REQUIRE_VAR"')
  .replaceAll('require("ws")', '"MLC_DUMMY_REQUIRE_VAR"');

if (source !== original) {
  writeFileSync(file, source);
  console.log("[HitBoy AI Lab] Applied WebLLM Next.js compatibility patch.");
} else {
  console.log("[HitBoy AI Lab] WebLLM bundle already clean or upstream output has changed; no patch needed.");
}
