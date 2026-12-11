const SITE_ORIGIN = "https://blog.matrixqr.cc";

function escapeHtml(value = "") {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getArticlePath(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
        const url = new URL(value, SITE_ORIGIN);
        return url.origin === SITE_ORIGIN ? url.pathname : "";
    } catch {
        return "";
    }
}

function getSafeArticleImageUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
        const url = new URL(value, SITE_ORIGIN);
        return url.protocol === "https:" && url.origin === SITE_ORIGIN ? url.href : "";
    } catch {
        return "";
    }
}

function renderArticleCardImage(post, options = {}) {
    const href = getArticlePath(post && post.url);
    if (!href) return "";

    const title = String((post && post.title) || "Article");
    const image = getSafeArticleImageUrl(post && post.image);
    const alt = escapeHtml((post && post.imageAlt) || title);
    const loading = options.loading === "eager" ? "eager" : "lazy";
    const fetchPriority = options.fetchPriority === "high" ? ' fetchpriority="high"' : "";
    const width = Number.isInteger(options.width) && options.width > 0 ? options.width : 640;
    const height = Number.isInteger(options.height) && options.height > 0 ? options.height : 360;
    const containerClass = options.containerClass ||
        "w-full md:w-[42%] min-w-0 md:min-w-[128px] max-w-none md:max-w-[220px] shrink-0 aspect-[16/9] md:aspect-[4/3] overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950";

    const media = image
        ? '<img src="' + escapeHtml(image) + '" alt="' + alt + '" width="' + width +
            '" height="' + height + '" loading="' + loading +
            '" decoding="async"' + fetchPriority +
            ' class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105">'
        : '<span class="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 text-xs font-semibold tracking-widest text-slate-500" aria-hidden="true">MATRIXQR · ARTICLE</span>';

    return '<div class="' + escapeHtml(containerClass) + '">' + media + '</div>';
}

module.exports = { getArticlePath, getSafeArticleImageUrl, renderArticleCardImage };
