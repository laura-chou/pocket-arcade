// Fails when static UI copy uses a CJK character the subset fonts do not ship.
// The subset only covers 400/900 of the characters the game was designed with,
// so new copy silently falls back to a system font (or renders blank).
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const strict = process.argv.includes("--strict");

const cjk = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/gu;

const read = (path) => readFileSync(join(root, path), "utf8");

const covered = new Set();
for (const [, ranges] of read("css/fonts.css").matchAll(/unicode-range:\s*([^;]+);/g)) {
  for (const part of ranges.split(",")) {
    const [from, to] = part.trim().replace(/^U\+/i, "").split("-");
    const start = parseInt(from, 16);
    const end = to ? parseInt(to, 16) : start;
    for (let code = start; code <= end; code += 1) {
      covered.add(code);
    }
  }
}

const htmlFiles = ["index.html", ...readdirSync(join(root, "html")).filter((f) => f.endsWith(".html")).map((f) => `html/${f}`)];
const jsFiles = readdirSync(join(root, "js"))
  .filter((f) => f.endsWith(".js") && !f.includes(".min.") && !/^(jquery|sweetalert2|particles)/.test(f))
  .map((f) => `js/${f}`);

const ATTRIBUTES = /(?:aria-label|placeholder|alt|title)="([^"]*)"/gi;

const stripMarkup = (html) => {
  const attributes = [...html.matchAll(ATTRIBUTES)].map(([, value]) => value).join(" ");
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ");
  return `${text} ${attributes}`;
};

const stripComments = (js) => js
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  .replace(/(^|[^:])\/\/.*$/gm, "$1 ");

const missing = new Map();
const collect = (file, text) => {
  for (const char of text.match(cjk) ?? []) {
    const code = char.codePointAt(0);
    if (covered.has(code)) {
      continue;
    }
    if (!missing.has(char)) {
      missing.set(char, new Set());
    }
    missing.get(char).add(file);
  }
};

for (const file of htmlFiles) {
  collect(file, stripMarkup(read(file)));
}
for (const file of jsFiles) {
  collect(file, stripComments(read(file)));
}

if (missing.size === 0) {
  console.log(`Font subset covers every CJK character in ${htmlFiles.length + jsFiles.length} source files.`);
  process.exit(0);
}

console.error(`Font subset is missing ${missing.size} character(s) used in UI copy:`);
for (const [char, files] of [...missing].sort()) {
  const code = char.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
  console.error(`  ${char}  U+${code}  ${[...files].join(", ")}`);
}
console.error("\nEither reword the copy or regenerate the subset so it includes these code points.");
process.exit(strict ? 1 : 0);
