const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const { renderArticleCardImage } = require("./article-card-image");

test("renders a same-site article image with accessible alt text and lazy loading", () => {
    const html = renderArticleCardImage({
        title: "A <Guide> & More",
        url: "https://blog.matrixqr.cc/posts/example",
        image: "/posts/images/example.webp",
        imageAlt: 'Guide "cover" & details'
    });

    assert.ok(html.includes('class="w-full md:w-[42%] min-w-0 md:min-w-[128px] max-w-none md:max-w-[220px] shrink-0 aspect-[16/9] md:aspect-[4/3] overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950"'));
    assert.match(html, /src="https:\/\/blog\.matrixqr\.cc\/posts\/images\/example\.webp"/);
    assert.match(html, /alt="Guide &quot;cover&quot; &amp; details"/);
    assert.match(html, /width="640" height="360" loading="lazy" decoding="async"/);
    assert.match(html, /aspect-\[4\/3\]/);
});

test("uses a consistent visual fallback when an article has no safe preview image", () => {
    const html = renderArticleCardImage({
        title: "No image article",
        url: "/posts/no-image",
        image: "https://images.example.com/cover.webp"
    });

    assert.ok(html.includes('class="w-full md:w-[42%] min-w-0 md:min-w-[128px] max-w-none md:max-w-[220px] shrink-0 aspect-[16/9] md:aspect-[4/3] overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950"'));
    assert.match(html, /MATRIXQR · ARTICLE/);
    assert.doesNotMatch(html, /<img\b/);
    assert.doesNotMatch(html, /images\.example\.com/);
});

test("rejects external article destinations and unsafe image protocols", () => {
    assert.equal(renderArticleCardImage({
        title: "External",
        url: "https://example.com/posts/external",
        image: "https://blog.matrixqr.cc/cover.webp"
    }), "");

    const html = renderArticleCardImage({
        title: "Unsafe image",
        url: "/posts/unsafe",
        image: "javascript:alert(1)"
    });
    assert.match(html, /MATRIXQR · ARTICLE/);
    assert.doesNotMatch(html, /javascript:/i);
});

test("supports the single eager, high-priority featured image", () => {
    const html = renderArticleCardImage({
        title: "Featured",
        url: "/posts/featured",
        image: "/posts/images/featured.webp"
    }, {
        loading: "eager",
        fetchPriority: "high",
        width: 1200,
        height: 675
    });

    assert.match(html, /width="1200" height="675" loading="eager" decoding="async" fetchpriority="high"/);
});


test("keeps generated cards within mobile width and wraps long text inside the card", () => {
    const generator = fs.readFileSync(path.join(__dirname, "update-homepage.js"), "utf8");
    assert.ok(generator.includes('class="w-full min-w-0 max-w-full box-border flex flex-col md:flex-row'));
    assert.ok(generator.includes('homepage-latest-card-content'));
    assert.ok(generator.includes('class="w-full md:w-auto min-w-0 max-w-full flex-1 space-y-3 ${contentClass}"'));
    assert.ok(generator.includes('homepage-latest-card-image w-full md:w-[42%] min-w-0 md:min-w-[128px] max-w-none md:max-w-[220px] shrink-0 aspect-[16/9] md:aspect-[4/3]'));
    assert.ok(generator.includes('class="break-words [overflow-wrap:anywhere] text-lg'));
    assert.ok(generator.includes('class="break-words [overflow-wrap:anywhere] text-slate-400 text-sm'));
});

test("keeps article cards stacked on mobile and horizontal from medium screens", () => {
    const expected = "flex flex-col md:flex-row items-stretch md:items-start gap-4";
    for (const file of [
        "index.html",
        "scripts/update-homepage.js",
        "scripts/generate-archive.js",
        "scripts/generate-category-pages.js"
    ]) {
        const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
        assert.ok(source.includes(expected), `${file} should use the responsive card layout`);
    }
});


test("forces a single-column layout when mobile browsers expose a wide CSS viewport", () => {
    const css = fs.readFileSync(path.join(__dirname, "..", "src", "input.css"), "utf8");
    assert.ok(css.includes("@media (max-width: 1279px)"));
    assert.ok(css.includes('body > div[class~="lg:grid-cols-12"]'));
    assert.ok(css.includes("box-sizing: border-box !important"));
    assert.ok(css.includes("main article.homepage-latest-card"));
    assert.ok(css.includes("homepage-latest-card-content"));
    assert.ok(css.includes("max-height: 150px !important"));
    assert.ok(!css.includes("main article > div {"));
    assert.ok(!css.includes("body > div[class~=\"lg:grid-cols-12\"] {\n    display: block !important;\n    width: 100% !important;"));
});
