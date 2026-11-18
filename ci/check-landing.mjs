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
const catalog = [
  { id: "yggr-1", price: "1.29", deployable: false },
  { id: "yggr-2", price: "1.99", deployable: false },
  { id: "yggr-2x", price: "2.69", deployable: true },
  { id: "yggr-4", price: "3.59", deployable: false },
  { id: "yggr-4x", price: "4.99", deployable: true },
  { id: "yggr-8", price: "6.79", deployable: false },
  { id: "yggr-8x", price: "8.99", deployable: false },
];
const enterpriseStart = indexHtml.indexOf('<div class="plan-card enterprise">');
const starts = catalog.map(({ id }) => indexHtml.indexOf(`data-plan="${id}"`));

catalog.forEach(({ id, price, deployable }, i) => {
  const start = starts[i];
  const end = i + 1 < catalog.length ? starts[i + 1] : enterpriseStart;
  if (start < 0 || end < start) {
    fail(`index.html: plan card ${id} missing or out of order`);
    return;
  }
  const card = indexHtml.slice(start, end);
  const before = failures;
  if (!card.includes(`<span class="amount serif">${price}</span><span class="unit">EUR / month</span>`)) {
    fail(`index.html: ${id} must show ${price} EUR / month`);
  }
  const linksDeploy = card.includes('href="https://app.yggr.io/deploy"');
  const comingSoon = card.includes('aria-disabled="true">Coming soon</span>');
  if (deployable && !linksDeploy) fail(`index.html: ${id} must link to the production deploy page`);
  if (!deployable && (linksDeploy || !comingSoon)) fail(`index.html: ${id} must be a non-clickable future plan`);
  if (failures === before) console.log(`ok   index.html: ${id} ${price} EUR, ${deployable ? "deployable" : "coming soon"}`);
});

console.log(`\n${failures === 0 ? "PASS" : "FAILED"} — ${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);
