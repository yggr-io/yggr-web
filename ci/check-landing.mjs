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
  { file: "index.html", needle: 'href="https://app.yggr.io/auth?next=%2Fdashboard" class="btn-secondary">Log in</a>', label: "Log in → portal sign-in, lands on dashboard" },
  { file: "index.html", needle: 'aria-disabled="true">Coming soon</span>', label: "future-plan CTA (Coming soon)" },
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

const indexHtml = readFileSync(join(srcDir, "index.html"), "utf8");
// High-growth launch catalog (EUR / month). Only plans the portal can sell today
// (2X and 4X match the portal's current yggr-2 / yggr-4 specs) link to the
// deploy page; the rest must be non-clickable "Coming soon".
// In the page: the deployable plans are price cards (<article class="plan">),
// and the coming-soon plans are rows in the "Five more sizes open later" table
// (<tbody id="sizes">), which must hold no links.
const catalog = [
  { id: "yggr-1", name: "YGGR-1", price: "1.29", deployable: false },
  { id: "yggr-2", name: "YGGR-2", price: "1.99", deployable: false },
  { id: "yggr-2x", name: "YGGR-2X", price: "2.69", deployable: true },
  { id: "yggr-4", name: "YGGR-4", price: "3.59", deployable: false },
  { id: "yggr-4x", name: "YGGR-4X", price: "4.99", deployable: true },
  { id: "yggr-8", name: "YGGR-8", price: "6.79", deployable: false },
  { id: "yggr-8x", name: "YGGR-8X", price: "8.99", deployable: false },
];

const cards = [...indexHtml.matchAll(/<article class="plan"[^>]*>([\s\S]*?)<\/article>/g)].map((m) => m[1]);
const cardName = (card) => (card.match(/<h3[^>]*>([^<]+)<\/h3>/) || [])[1];
const sizesMatch = indexHtml.match(/<tbody id="sizes">([\s\S]*?)<\/tbody>/);
const rows = sizesMatch ? [...sizesMatch[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]) : [];
const rowName = (row) => (row.match(/<th scope="row">([^<]+)<\/th>/) || [])[1];
if (!sizesMatch) fail("index.html: coming-soon sizes table (<tbody id=\"sizes\">) missing");

const deployable = catalog.filter((p) => p.deployable).map((p) => p.name);
const later = catalog.filter((p) => !p.deployable).map((p) => p.name);
if (cards.map(cardName).join() !== deployable.join()) {
  fail(`index.html: price cards must be ${deployable.join(", ")} in that order (found ${cards.map(cardName).join(", ") || "none"})`);
}
if (rows.map(rowName).join() !== later.join()) {
  fail(`index.html: coming-soon table must list ${later.join(", ")} in that order (found ${rows.map(rowName).join(", ") || "none"})`);
}

catalog.forEach(({ id, name, price, deployable }) => {
  const before = failures;
  if (deployable) {
    const card = cards.find((c) => cardName(c) === name);
    if (!card) return;
    if (!card.includes(`<b>€${price}</b><span>a month</span>`)) fail(`index.html: ${id} card must show €${price} a month`);
    if (!card.includes('href="https://app.yggr.io/deploy"')) fail(`index.html: ${id} must link to the production deploy page`);
  } else {
    const row = rows.find((r) => rowName(r) === name);
    if (!row) return;
    if (!row.includes(`<td>€${price}</td>`)) fail(`index.html: ${id} must show €${price}`);
    if (/<a\b/.test(row)) fail(`index.html: ${id} must be a non-clickable future plan`);
  }
  if (failures === before) console.log(`ok   index.html: ${id} ${price} EUR, ${deployable ? "deployable" : "coming soon"}`);
});

console.log(`\n${failures === 0 ? "PASS" : "FAILED"} — ${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);
