const SITE_ORIGIN = "https://blog.matrixqr.cc";

function decodeHtmlEntities(value = "") {
    return String(value)
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
}

function getAttribute(tag, name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = tag.match(new RegExp("\\b" + escaped + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
    return match ? decodeHtmlEntities(match[1] ?? match[2] ?? match[3] ?? "") : "";
}

function normalizeArticleImage(value, canonical) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
        const candidate = decodeHtmlEntities(value.trim());
        const url = new URL(candidate, canonical || SITE_ORIGIN);
        if (url.protocol !== "https:" || url.origin !== SITE_ORIGIN) return "";
        url.hash = "";
        return url.href;
    } catch {
        return "";
    }
}

function getJsonLdImageCandidates(jsonLd) {
    const value = jsonLd && jsonLd.image;
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) {
        return value.flatMap(item => {
            if (typeof item === "string") return [item];
            if (item && typeof item === "object") return [item.url, item.contentUrl].filter(Boolean);
            return [];
        });
    }
    if (value && typeof value === "object") return [value.url, value.contentUrl].filter(Boolean);
    return [];
}

function getBodyImageCandidates(html) {
    const candidates = [];
    for (const match of html.matchAll(/<img\\b[^>]*>/gi)) {
        const tag = match[0];
        const alt = getAttribute(tag, "alt");
        for (const attr of ["src", "data-src", "data-lazy-src", "data-original", "data-original-src"]) {
            const value = getAttribute(tag, attr);
            if (value) candidates.push({ value, alt });
        }
        const srcset = getAttribute(tag, "srcset") || getAttribute(tag, "data-srcset");
        if (srcset) {
            for (const item of srcset.split(",")) {
                const value = item.trim().split(/\\s+/)[0];
                if (value) candidates.push({ value, alt });
            }
        }
    }
    return candidates;
}

function getArticleImage(html, jsonLd, canonical, title) {
    const ogImage = [];
    const twitterImage = [];
    for (const match of html.matchAll(/<meta\\b[^>]*>/gi)) {
        const tag = match[0];
        const property = getAttribute(tag, "property").toLowerCase();
        const name = getAttribute(tag, "name").toLowerCase();
        const content = getAttribute(tag, "content");
        if (!content) continue;
        if (property === "og:image") ogImage.push({ value: content, alt: "" });
        if (name === "twitter:image") twitterImage.push({ value: content, alt: "" });
    }

    const candidates = [
        ...ogImage,
        ...twitterImage,
        ...getJsonLdImageCandidates(jsonLd).map(value => ({ value, alt: "" })),
        ...getBodyImageCandidates(html)
    ];

    const selected = candidates
        .map(candidate => ({
            url: normalizeArticleImage(candidate.value, canonical),
            alt: candidate.alt || ""
        }))
        .find(candidate => candidate.url);

    const imageAlt = selected
        ? (getMetaAlt(html) || selected.alt || title || "Article image").trim()
        : "";

    return { image: selected ? selected.url : "", imageAlt };
}

function getMetaAlt(html) {
    for (const match of html.matchAll(/<meta\\b[^>]*>/gi)) {
        const tag = match[0];
        const property = getAttribute(tag, "property").toLowerCase();
        const name = getAttribute(tag, "name").toLowerCase();
        if (property === "og:image:alt" || name === "twitter:image:alt") {
            const content = getAttribute(tag, "content");
            if (content) return content;
        }
    }
    return "";
}

module.exports = { getArticleImage, normalizeArticleImage };
