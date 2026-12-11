import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./src/lib/catalog.ts", import.meta.url), "utf8");
const rows = source.split(/\r?\n/).filter(line => /^\s*\{\s*id:\s*"/.test(line));
const entries = rows.map((line, index) => {
  const id = line.match(/\bid:\s*"([^"]+)"/)?.[1];
  const runtimeId = line.match(/\bruntimeId:\s*"([^"]+)"/)?.[1];
  const kind = line.match(/\bkind:\s*"(text|code|image|video)"/)?.[1];
  const status = line.match(/\bstatus:\s*"(ready|experimental)"/)?.[1];
  const engine = line.match(/\bengine:\s*"(webllm|web-txt2img|frame-composer|external-browser|none)"/)?.[1];
  if (!id || !kind || !status) throw new Error(`Could not parse model catalogue entry on line ${index + 1}.`);
  return { id, runtimeId, kind, status, engine };
});
const duplicates = entries.map(entry => entry.id).filter((id, index, all) => all.indexOf(id) !== index);
if (duplicates.length) throw new Error(`Duplicate model IDs: ${[...new Set(duplicates)].join(", ")}`);
for (const entry of entries) {
  if (entry.status === "ready" && (!entry.engine || entry.engine === "none")) throw new Error(`${entry.id} is marked ready but has no runnable engine.`);
  if (entry.status === "ready" && entry.engine !== "none" && !entry.runtimeId) throw new Error(`${entry.id} is marked ready but has no runtimeId.`);
  if (entry.engine === "webllm" && !entry.runtimeId?.endsWith("-MLC")) throw new Error(`${entry.id} has an invalid WebLLM runtimeId.`);
}
console.log(`Model catalogue OK: ${entries.length} entries, unique IDs, runnable states consistent.`);
