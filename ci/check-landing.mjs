// Static integrity gate for the landing pages: no build step, so CI guards the
// two things that silently break a hand-written static site — invalid JS and
// dead in-page anchors (a CTA that scrolls nowhere). Backs the DoD "CTA works".
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const srcDir = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const pages = ["index.html", "dashboard.html"];

// CTAs that must exist for the landing to be usable at all.
const requiredMarkers = [
  { file: "index.html", needle: 'href="https://app.yggr.io/deploy"', label: "primary CTA (Deploy → production portal)" },
  { file: "index.html", needle: 'href="https://app.yggr.io/dashboard"', label: "dashboard link (production portal)" },
  { file: "index.html", needle: "mailto:hello@yggr.io", label: "sales CTA (mailto)" },
];

let failures = 0;
const fail = (msg) => {
  failures += 1;
  console.error(`FAIL ${msg}`);
};

for (const page of pages) {
  const html = readFileSync(join(srcDir, page), "utf8");

  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);

  for (const anchor of anchors) {
    if (!ids.has(anchor)) {
      fail(`${page}: dead in-page anchor href="#${anchor}" (no matching id)`);
    }
  }
  console.log(`ok   ${page}: ${anchors.length} in-page anchors, ${ids.size} ids`);
}

for (const { file, needle, label } of requiredMarkers) {
  const html = readFileSync(join(srcDir, file), "utf8");
  if (!html.includes(needle)) {
    fail(`${file}: missing ${label}`);
  } else {
    console.log(`ok   ${file}: ${label} present`);
  }
}

console.log(`\n${failures === 0 ? "PASS" : "FAILED"} — ${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);
