"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const GENERATOR = path.join(__dirname, "generate-rss.js");

test("RSS generator creates a sorted, escaped feed and excludes the privacy policy", t => {
    const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "matrixqr-rss-"));
    t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
    fs.writeFileSync(path.join(fixture, "posts.json"), JSON.stringify([
        {
            title: "Older article & guide",
            description: "A practical <guide> for QR & privacy.",
            datePublished: "2026-10-01T10:00:00Z",
            url: "https://blog.matrixqr.cc/posts/older-guide/",
            category: "QR Code Security & Privacy"
        },
        {
            title: "Newer article",
            description: "Newest guide.",
            datePublished: "2026-11-02T12:30:00+00:00",
            url: "https://blog.matrixqr.cc/posts/newer-guide/",
            category: "General"
        },
        {
            title: "Privacy policy",
            description: "Policy page.",
            datePublished: "2026-11-03T00:00:00Z",
            url: "https://blog.matrixqr.cc/posts/privacy-policy"
        },
        {
            title: "External URL",
            description: "Must not enter the feed.",
            datePublished: "2026-11-04T00:00:00Z",
            url: "https://example.com/external"
        }
    ]));

    const run = spawnSync(process.execPath, [GENERATOR], {
        cwd: ROOT,
        env: { ...process.env, MATRIXQR_BUILD_ROOT: fixture },
        encoding: "utf8"
    });
    assert.equal(run.status, 0, run.stderr || run.stdout);

    const xml = fs.readFileSync(path.join(fixture, "rss.xml"), "utf8");
    assert.match(xml, /<rss version="2\.0"/);
    assert.match(xml, /<atom:link href="https:\/\/blog\.matrixqr\.cc\/rss\.xml" rel="self" type="application\/rss\+xml"/);
    assert.match(xml, /Older article &amp; guide/);
    assert.match(xml, /A practical &lt;guide&gt; for QR &amp; privacy\./);
    assert.ok(xml.indexOf("Newer article") < xml.indexOf("Older article &amp; guide"), "items should be newest first");
    assert.ok(!xml.includes("privacy-policy"));
    assert.ok(!xml.includes("example.com"));
    assert.equal((xml.match(/<item>/g) || []).length, 2);
});

test("RSS generator fails closed for invalid article dates and off-site canonical URLs", t => {
    const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "matrixqr-rss-invalid-"));
    t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));

    const runWith = posts => {
        fs.writeFileSync(path.join(fixture, "posts.json"), JSON.stringify(posts));
        return spawnSync(process.execPath, [GENERATOR], {
            cwd: ROOT,
            env: { ...process.env, MATRIXQR_BUILD_ROOT: fixture },
            encoding: "utf8"
        });
    };

    const invalidDate = runWith([{
        title: "Bad date",
        datePublished: "not-a-date",
        url: "https://blog.matrixqr.cc/posts/bad-date"
    }]);
    assert.notEqual(invalidDate.status, 0);
    assert.match(invalidDate.stderr, /invalid datePublished/);

    const externalUrl = runWith([{
        title: "External",
        datePublished: "2026-11-01T00:00:00Z",
        url: "https://example.com/posts/external"
    }]);
    assert.notEqual(externalUrl.status, 0);
    assert.match(externalUrl.stderr, /canonical HTTPS URL/);
});
