const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const INDEX_FILE = path.join(ROOT, "index.html");
const CSS_FILE = path.join(ROOT, "dist", "output.css");
const START = "<!-- AUTO-POSTS-START -->";
const END = "<!-- AUTO-POSTS-END -->";

function fail(message) {
    console.error(`FINAL HOMEPAGE VALIDATION FAILED: ${message}`);
    process.exit(1);
}

function countOccurrences(source, value) {
    return source.split(value).length - 1;
}

if (!fs.existsSync(INDEX_FILE)) fail("index.html does not exist.");
if (!fs.existsSync(CSS_FILE)) fail("dist/output.css does not exist. Run the production CSS build first.");

const html = fs.readFileSync(INDEX_FILE, "utf8");
if (countOccurrences(html, START) !== 1 || countOccurrences(html, END) !== 1) {
    fail("Latest Articles markers must each appear exactly once.");
}

const start = html.indexOf(START) + START.length;
const end = html.indexOf(END);
if (end <= start) fail("Latest Articles markers are missing or out of order.");

const latestHtml = html.slice(start, end);
const cards = [...latestHtml.matchAll(/<article\\b[^>]*>[\\s\\S]*?<\\/article>/gi)].map(match => match[0]);
if (cards.length === 0) fail("No generated article cards were found in the final Latest Articles section.");

for (const [index, card] of cards.entries()) {
    const openingTag = card.match(/^<article\\b[^>]*>/i)?.[0] || "";
    const classValue = openingTag.match(/\\bclass=["']([^"']*)["']/i)?.[1] || "";
    const label = `Latest Articles card #${index + 1}`;

    if (!classValue.split(/\\s+/).includes("homepage-latest-card")) {
        fail(`${label} is missing homepage-latest-card.`);
    }
    if (!/\\bflex\\s+flex-col\\s+md:flex-row\\b/.test(classValue)) {
        fail(`${label} is not mobile-first (expected flex-col md:flex-row).`);
    }
    if (!/\\bw-full\\b/.test(classValue) || !/\\bmin-w-0\\b/.test(classValue) ||
        !/\\bmax-w-full\\b/.test(classValue) || !/\\bbox-border\\b/.test(classValue)) {
        fail(`${label} is missing width-containment classes.`);
    }
    if (/\\bflex\\s+items-start\\b/.test(classValue)) {
        fail(`${label} contains the legacy horizontal flex layout.`);
    }
    if (!/homepage-latest-card-image[^"']*\\bw-full\\b/.test(card)) {
        fail(`${label} is missing the responsive image wrapper.`);
    }
    if (!/homepage-latest-card-content/.test(card)) {
        fail(`${label} is missing the bounded content wrapper.`);
    }
    if (!/<h3\\b[^>]*class=["'][^"']*break-words[^"']*overflow-wrap:anywhere/i.test(card)) {
        fail(`${label} title is missing long-word wrapping rules.`);
    }
    if (!/<p\\b[^>]*class=["'][^"']*break-words[^"']*overflow-wrap:anywhere/i.test(card)) {
        fail(`${label} description is missing long-word wrapping rules.`);
    }
}

const css = fs.readFileSync(CSS_FILE, "utf8");
for (const token of ["overflow-wrap:anywhere", ".break-words", ".min-w-0", ".max-w-full"]) {
    if (!css.includes(token)) fail(`Production CSS is missing required card utility: ${token}`);
}

console.log(`Final homepage validation passed: ${cards.length} Latest Articles card(s) use the mobile-first layout, bounded widths, text wrapping, and compiled CSS.`);
