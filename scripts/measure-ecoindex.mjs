/**
 * Measure EcoIndex for MeinEnergie and update project files.
 * Usage: node scripts/measure-ecoindex.mjs [url]
 *
 * Updates: data/sustainability.json (appends entry), frontend/index.html (footer)
 * Pass --dry-run to print without writing.
 */

import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const args = process.argv.slice(2).filter(a => a !== "--dry-run");
const dryRun = process.argv.includes("--dry-run");
const TARGET = args[0] || "http://localhost:8000/";

// EcoIndex quantiles (httparchive reference, from cnumr/GreenIT-Analysis)
const Q_DOM = [0,47,75,159,233,298,358,417,476,537,603,674,753,843,949,1076,1237,1459,1801,2479,594601];
const Q_SIZE = [0,1.37,144.7,319.53,479.46,631.97,783.38,937.91,1098.62,1265.47,1448.32,1648.27,1876.08,2142.06,2465.37,2866.31,3401.59,4155.73,5400.08,8037.54,223212.26];
const Q_REQ = [0,2,5,8,11,15,19,24,30,37,46,58,70,83,100,116,135,155,186,223,11032];

function quantile(value, q) {
  for (let i = 1; i < q.length; i++) {
    if (value < q[i]) return i - 1 + (value - q[i - 1]) / (q[i] - q[i - 1]);
  }
  return q.length - 1;
}

function ecoIndex(dom, sizeKB, requests) {
  return Math.round((100 - 5 * (3 * quantile(dom, Q_DOM) + 2 * quantile(sizeKB, Q_SIZE) + quantile(requests, Q_REQ)) / 6) * 100) / 100;
}

function grade(s) { return s >= 80 ? "A" : s >= 70 ? "B" : s >= 55 ? "C" : s >= 40 ? "D" : s >= 25 ? "E" : s >= 10 ? "F" : "G"; }

// Measure
const browser = await chromium.launch();
const page = await browser.newPage();
let reqCount = 0, transferBytes = 0;

page.on("response", (res) => {
  reqCount++;
  const len = res.headers()["content-length"];
  if (len) transferBytes += parseInt(len, 10);
});

await page.goto(TARGET, { waitUntil: "networkidle" });
const dom = await page.evaluate(() => document.querySelectorAll("*").length);
await browser.close();

const sizeKB = Math.round(transferBytes / 1024 * 100) / 100;
const score = ecoIndex(dom, sizeKB, reqCount);
const g = grade(score);
const co2g = Math.round((2 + (score / 100) * -1.642) * 100) / 100;
const waterCl = Math.round((3 + (score / 100) * -2.508) * 100) / 100;
const today = new Date().toISOString().slice(0, 10);

console.log(`EcoIndex: ${score} (${g})`);
console.log(`  CO₂: ${co2g} g/visit  ·  Water: ${waterCl} cl/visit`);
console.log(`  ${reqCount} requests  ·  ${sizeKB} KB  ·  ${dom} DOM elements`);

if (dryRun) process.exit(0);

// Update sustainability.json
const jsonPath = resolve(ROOT, "data/sustainability.json");
const data = JSON.parse(readFileSync(jsonPath, "utf8"));
const entry = { score, grade: g, co2_g: co2g, water_cl: waterCl, requests: reqCount, size_kb: sizeKB, dom };

// Find today's entry or create one
const existing = data.measurements.find(m => m.date === today);
if (existing) {
  existing.ecoindex = entry;
} else {
  data.measurements.push({ date: today, ecoindex: entry, greenframe: null });
}
writeFileSync(jsonPath, JSON.stringify(data, null, 2) + "\n");
console.log(`Updated ${jsonPath}`);

// Update footer in index.html
const htmlPath = resolve(ROOT, "frontend/index.html");
let html = readFileSync(htmlPath, "utf8");
const dateStr = new Date(today).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const footer = `  <footer>
    <span class="footer-grade">EcoIndex ${g} (${score})</span>
    <span class="footer-sep">&middot;</span> ${co2g} gCO&#8322;/visit
    <span class="footer-sep">&middot;</span> ${Math.round(sizeKB)} KB
    <span class="footer-sep">&middot;</span> ${dom} DOM
    <span class="footer-sep">&middot;</span> ${reqCount} req
    <span class="footer-sep">&middot;</span> <span style="opacity:0.6">Measured ${dateStr}</span>
  </footer>`;
html = html.replace(/<footer>[\s\S]*?<\/footer>/, footer);
writeFileSync(htmlPath, html);
console.log(`Updated ${htmlPath}`);
