const assert = require("node:assert/strict");
const test = require("node:test");
const { renderArticleCardImage } = require("./article-card-image");

test("renders a same-site article image with accessible alt text and lazy loading", () => {
    const html = renderArticleCardImage({
        title: "A <Guide> & More",
        url: "https://blog.matrixqr.cc/posts/example",
        image: "/posts/images/example.webp",
        imageAlt: 'Guide "cover" & details'
    });

    assert.match(html, /class="w-\[42%\] min-w-\[128px\] max-w-\[220px\] shrink-0 aspect-\[4\/3\]/);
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

    assert.match(html, /class="w-\[42%\] min-w-\[128px\] max-w-\[220px\] shrink-0 aspect-\[4\/3\]/);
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
