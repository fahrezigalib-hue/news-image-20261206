// News Image 20261206 — entry for make.fun.
// The front page is stored as base64 text parts next to this file; the
// program joins them in numeric order, decodes them, verifies the image
// against a pinned SHA-256, and writes it to /output/entry.png. The image
// is a JPEG (the rules allow PNG or JPEG, told apart by first bytes) and
// stays under the 1 MiB cap.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const EXPECTED_SHA256 =
  "fd3b080808c7b7429e2eb6dc28da6c1a9fbba2fafa81e1597418cc0733aadc75";
const MAX_BYTES = 1_048_576;

const parts = readdirSync(here)
  .filter((name) => /^entry-part-\d+\.b64$/.test(name))
  .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
if (parts.length === 0) {
  throw new Error("no entry-part-*.b64 files found");
}

const b64 = parts.map((name) => readFileSync(join(here, name), "utf8").trim()).join("");
const image = Buffer.from(b64, "base64");

const digest = createHash("sha256").update(image).digest("hex");
if (digest !== EXPECTED_SHA256) {
  throw new Error(`image hash mismatch: ${digest}`);
}
if (image.length > MAX_BYTES) {
  throw new Error(`image over the 1 MiB cap: ${image.length} bytes`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), image);
console.log(`wrote entry.png (${image.length} bytes, sha256 ${digest})`);
