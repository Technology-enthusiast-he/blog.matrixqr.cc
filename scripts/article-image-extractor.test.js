const assert = require("node:assert/strict");
const test = require("node:test");
const { getArticleImage, normalizeArticleImage } = require("./article-image-extractor");

test("prefers the first safe same-site candidate instead of stopping at an external OG image", () => {
    const html = [
        '<meta property="og:image" content="https://cdn.example.com/cover.webp">',
        '<meta name="twitter:image" content="https://blog.matrixqr.cc/posts/images/twitter.webp">',
        '<img src="/posts/images/body.webp" alt="Body image">'
    ].join("\n");

    assert.deepEqual(
        getArticleImage(html, null, "https://blog.matrixqr.cc/posts/example", "Example"),
        {
            image: "https://blog.matrixqr.cc/posts/images/twitter.webp",
            imageAlt: "Example"
        }
    );
});

test("falls back to body images when social metadata contains no safe same-site image", () => {
    const html = [
        '<meta property="og:image" content="http://blog.matrixqr.cc/posts/images/insecure.webp">',
        '<meta name="twitter:image" content="https://other.example/cover.webp">',
        '<img src="images/body.webp" alt="Article body image">'
    ].join("\n");

    assert.deepEqual(
        getArticleImage(html, null, "https://blog.matrixqr.cc/posts/example", "Example"),
        {
            image: "https://blog.matrixqr.cc/posts/images/body.webp",
            imageAlt: "Article body image"
        }
    );
});

test("supports JSON-LD image objects and arrays", () => {
    const result = getArticleImage(
        "",
        { image: [{ url: "https://outside.example/a.webp" }, { contentUrl: "/posts/images/schema.webp" }] },
        "https://blog.matrixqr.cc/posts/example",
        "Schema image"
    );

    assert.equal(result.image, "https://blog.matrixqr.cc/posts/images/schema.webp");
    assert.equal(result.imageAlt, "Schema image");
});

test("recognizes lazy-loaded image attributes and srcset candidates", () => {
    const html = '<img data-src="/posts/images/lazy.webp" data-srcset="/posts/images/small.webp 480w, /posts/images/large.webp 960w" alt="Lazy image">';
    const result = getArticleImage(html, null, "https://blog.matrixqr.cc/posts/example", "Example");

    assert.equal(result.image, "https://blog.matrixqr.cc/posts/images/lazy.webp");
    assert.equal(result.imageAlt, "Lazy image");
});

test("rejects external hosts, insecure HTTP, and unsafe protocols", () => {
    assert.equal(normalizeArticleImage("https://cdn.example.com/a.webp", "https://blog.matrixqr.cc/posts/x"), "");
    assert.equal(normalizeArticleImage("http://blog.matrixqr.cc/a.webp", "https://blog.matrixqr.cc/posts/x"), "");
    assert.equal(normalizeArticleImage("javascript:alert(1)", "https://blog.matrixqr.cc/posts/x"), "");
    assert.equal(normalizeArticleImage("/posts/images/ok.webp", "https://blog.matrixqr.cc/posts/x"), "https://blog.matrixqr.cc/posts/images/ok.webp");
});
