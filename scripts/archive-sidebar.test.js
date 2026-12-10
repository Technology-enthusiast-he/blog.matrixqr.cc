const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");

function readSidebar(relativePath) {
    const html = fs.readFileSync(path.join(ROOT, relativePath), "utf8");
    const match = html.match(/<!-- Right: Sidebar -->[\\s\\S]*?<aside\\b[\\s\\S]*?<\\/aside>/i);
    assert.ok(match, `Right: Sidebar block not found in ${relativePath}`);
    return match[0].replace(/\\r\\n/g, "\\n").trim();
}

test("archive template keeps the exact homepage Right: Sidebar markup", () => {
    const homepageSidebar = readSidebar("index.html");
    const archiveSidebar = readSidebar("templates/archive-template.html.template");
    assert.equal(archiveSidebar, homepageSidebar);
});
