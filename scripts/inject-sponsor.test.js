const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { injectSponsor, walk } = require("./inject-sponsor");

test("keeps the compact Sponsor block aligned to the right sidebar on wide layouts", () => {
    const source = '<html><body><main class="lg:col-span-8">Content</main><footer>Footer</footer></body></html>';
    const result = injectSponsor(source);

    assert.ok(result.indexOf('aria-label="Sponsor"') < result.indexOf("<footer>"));
    assert.ok(result.includes('class="max-w-7xl mx-auto px-6 flex justify-end"'));
    assert.ok(result.includes('class="w-full lg:w-[calc(33.333333%_-_2rem)] rounded-2xl border border-slate-800/80 bg-[#080d1a]/70 px-5 py-4 sm:px-6"'));
    assert.ok(result.includes('href="https://replikasaatblog.com/"'));
    assert.ok(result.includes('rel="sponsored noopener noreferrer"'));
    assert.match(result, /<a[^>]*>\s*<span aria-hidden="true" class="h-7 w-1 rounded-full bg-cyan-300"><\/span>\s*Sponsor\s*<\/a>/);
    assert.doesNotMatch(result, /↗/);
    assert.doesNotMatch(result, /replikasaatblog\.com<\/a>/);
});

test("uses the article content width for article pages without a right sidebar", () => {
    const source = '<html><body><main class="flex-1 w-full max-w-4xl mx-auto px-6 py-12"><article>Content</article></main><footer>Footer</footer></body></html>';
    const result = injectSponsor(source);

    assert.ok(result.includes('class="max-w-4xl mx-auto px-6 flex justify-end"'));
    assert.ok(result.includes('class="w-full lg:w-[calc(33.333333%_-_2rem)] rounded-2xl border border-slate-800/80 bg-[#080d1a]/70 px-5 py-4 sm:px-6"'));
    assert.ok(result.indexOf('aria-label="Sponsor"') < result.indexOf("<footer>"));
});

test("is idempotent and does not duplicate the Sponsor block", () => {
    const once = injectSponsor("<html><body><footer>Footer</footer></body></html>");
    const twice = injectSponsor(once);

    assert.equal(twice, once);
    assert.equal((twice.match(/SITE-SPONSOR-START/g) || []).length, 1);
});

test("adds the Sponsor block to site HTML but preserves the protected article byte-for-byte", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "matrixqr-sponsor-"));
    try {
        fs.mkdirSync(path.join(root, "posts"), { recursive: true });
        const regular = path.join(root, "index.html");
        const protectedFile = path.join(root, "posts", "image-to-qr-menu-guide.html");
        const regularSource = "<html><body><footer>Footer</footer></body></html>";
        const protectedSource = "<html><body><footer>Protected Footer</footer></body></html>";

        fs.writeFileSync(regular, regularSource);
        fs.writeFileSync(protectedFile, protectedSource);

        const result = walk(root);

        assert.equal(result.changed, 1);
        assert.match(fs.readFileSync(regular, "utf8"), /SITE-SPONSOR-START/);
        assert.equal(fs.readFileSync(protectedFile, "utf8"), protectedSource);
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});

test("leaves an HTML document without a footer or body closing tag unchanged", () => {
    const source = "<html><head></head><body><main>Content</main>";
    assert.equal(injectSponsor(source), source);
});
