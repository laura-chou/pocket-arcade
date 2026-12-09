import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pages = ["index.html", "html/player.html", "html/rank.html", "html/start.html"];

const read = (file) => readFileSync(join(root, file), "utf8");

const localRefs = (file, html) => {
  const base = dirname(join(root, file));
  const refs = [];
  const pattern = /(?:href|src)="([^"]+)"|url\(([^)]+)\)/g;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    const ref = (match[1] ?? match[2]).trim().replace(/^['"]|['"]$/g, "");
    if (!ref || ref.includes("${") || /^(https?:|data:|#|\/\/)/.test(ref)) continue;
    refs.push({ ref, path: resolve(base, ref) });
  }
  return refs;
};

test("every stylesheet and script a page asks for exists", () => {
  for (const page of pages) {
    for (const { ref, path } of localRefs(page, read(page))) {
      assert.ok(existsSync(path), `${page} → ${ref} is missing`);
    }
  }
});

test("the fonts are served from the repository, not a font CDN", () => {
  for (const page of pages) {
    const html = read(page);
    assert.match(html, /css\/fonts\.css/, `${page} does not load css/fonts.css`);
    assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/, `${page} still reaches a font CDN`);
  }

  const css = read("css/fonts.css");
  assert.doesNotMatch(css, /https?:/, "css/fonts.css points outside the repository");
  assert.equal(css.match(/@font-face/g).length, 3);
  for (const { ref, path } of localRefs("css/fonts.css", css)) {
    assert.ok(existsSync(path), `css/fonts.css → ${ref} is missing`);
  }
});

test("the font files are real woff2 payloads", () => {
  for (const file of ["noto-sans-tc-400", "noto-sans-tc-700", "iansui-400"]) {
    const bytes = readFileSync(join(root, "fonts", `${file}.woff2`));
    assert.equal(bytes.subarray(0, 4).toString("latin1"), "wOF2", `${file}.woff2 is not woff2`);
    assert.ok(bytes.length > 100_000, `${file}.woff2 looks truncated`);
  }
});

test("the tab styling survives without bootstrap's stylesheet", () => {
  const base = read("css/base.css");
  assert.match(base, /\.tab-content > \.tab-pane\s*{\s*display:\s*none/, "hidden tabs would all show");
  assert.match(base, /\.tab-content > \.active\s*{\s*display:\s*block/, "the active tab would stay hidden");
  assert.match(base, /\.nav\s*{[^}]*list-style:\s*none/, "the avatar list would grow bullets");
});
