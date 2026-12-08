"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = process.env.MATRIXQR_BUILD_ROOT
    ? path.resolve(process.env.MATRIXQR_BUILD_ROOT)
    : path.join(__dirname, "..");
const POSTS_FILE = path.join(ROOT, "posts.json");
const OUTPUT_FILE = path.join(ROOT, "rss.xml");
const SITE_URL = "https://blog.matrixqr.cc";
const FEED_URL = SITE_URL + "/rss.xml";
const CHANNEL_TITLE = "MatrixQR Blog – QR Code Technology & Privacy";
const CHANNEL_DESCRIPTION = "Practical tutorials and technical insights about QR code technology, browser-based QR generation, digital menus, and online privacy.";

function escapeXml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function isValidDate(value) {
    return typeof value === "string" && value.trim() !== "" && !Number.isNaN(Date.parse(value));
}

function normalizePost(post, index) {
    if (!post || typeof post !== "object") {
        throw new Error("Invalid post entry at index " + index + ".");
    }
    if (typeof post.title !== "string" || !post.title.trim()) {
        throw new Error("RSS post at index " + index + " is missing a title.");
    }
    if (!isValidDate(post.datePublished)) {
        throw new Error("RSS post \"" + post.title + "\" has an invalid datePublished value.");
    }

    let url;
    try {
        url = new URL(String(post.url || ""));
    } catch {
        throw new Error("RSS post \"" + post.title + "\" has an invalid URL.");
    }
    if (url.protocol !== "https:" || url.hostname !== new URL(SITE_URL).hostname) {
        throw new Error("RSS post \"" + post.title + "\" must use a canonical HTTPS URL on " + new URL(SITE_URL).hostname + ".");
    }

    if (url.pathname.replace(/\/+$/, "") === "/posts/privacy-policy") return null;

    return {
        title: post.title.trim(),
        description: typeof post.description === "string" ? post.description.trim() : "",
        datePublished: post.datePublished,
        url: url.href,
        category: typeof post.category === "string" ? post.category.trim() : ""
    };
}

function main() {
    if (!fs.existsSync(POSTS_FILE)) {
        throw new Error("posts.json was not found. Run generate-blog.js before generating the RSS feed.");
    }

    const posts = JSON.parse(fs.readFileSync(POSTS_FILE, "utf8"));
    if (!Array.isArray(posts)) throw new Error("posts.json must contain an array.");

    const items = posts
        .map(normalizePost)
        .filter(Boolean)
        .sort((a, b) => Date.parse(b.datePublished) - Date.parse(a.datePublished));

    if (!items.length) {
        throw new Error("No eligible article entries were found for the RSS feed.");
    }

    const latestDate = new Date(Math.max(...items.map(post => Date.parse(post.datePublished)))).toUTCString();
    const itemXml = items.map(post => {
        const category = post.category
            ? "\n      <category>" + escapeXml(post.category) + "</category>"
            : "";
        return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(post.url)}</link>
      <guid isPermaLink="true">${escapeXml(post.url)}</guid>
      <pubDate>${new Date(post.datePublished).toUTCString()}</pubDate>
      <description>${escapeXml(post.description)}</description>${category}
    </item>`;
    }).join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(CHANNEL_TITLE)}</title>
    <link>${SITE_URL}/</link>
    <description>${escapeXml(CHANNEL_DESCRIPTION)}</description>
    <language>en</language>
    <atom:link href="${FEED_URL}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${latestDate}</lastBuildDate>
    <generator>MatrixQR Blog static RSS generator</generator>
${itemXml}
  </channel>
</rss>
`;

    fs.writeFileSync(OUTPUT_FILE, xml, "utf8");
    console.log("RSS feed generated: " + items.length + " articles -> " + OUTPUT_FILE);
}

try {
    main();
} catch (error) {
    console.error("RSS feed generation failed:", error.message);
    process.exit(1);
}
