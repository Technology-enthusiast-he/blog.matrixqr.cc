const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");

test("Tailwind scans JavaScript generators that emit article-card markup", () => {
    const config = fs.readFileSync(path.join(root, "tailwind.config.js"), "utf8");
    assert.ok(config.includes('"./scripts/**/*.js"'));
});

test("production CSS contains the wrapping utilities used by generated cards", () => {
    const cssPath = path.join(root, "dist", "output.css");
    assert.ok(fs.existsSync(cssPath), "Tailwind production CSS must exist before this test runs");
    const css = fs.readFileSync(cssPath, "utf8");

    assert.match(css, /overflow-wrap:anywhere/);
    assert.match(css, /\.break-words/);
    assert.match(css, /\.min-w-0/);
    assert.match(css, /\.max-w-full/);
});
