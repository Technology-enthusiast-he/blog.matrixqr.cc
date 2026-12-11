const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon"
};

function startServer() {
  const server = http.createServer((request, response) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }

    const requested = path.resolve(root, "." + pathname);
    if (requested !== root && !requested.startsWith(root + path.sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    let filePath = requested;
    try {
      if (fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, "index.html");
      const body = fs.readFileSync(filePath);
      response.writeHead(200, {
        "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store"
      });
      response.end(body);
    } catch {
      response.writeHead(404).end("Not found");
    }
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({
        server,
        url: "http://127.0.0.1:" + address.port + "/"
      });
    });
  });
}

async function inspectLayout(page, width, expectedDirection) {
  await page.setViewportSize({ width, height: 900 });
  await page.waitForTimeout(80);

  const metrics = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("main article.homepage-latest-card")];
    const card = cards[0];
    if (!card) throw new Error("No Latest Articles card found");

    const image = card.querySelector(":scope > .homepage-latest-card-image");
    const content = card.querySelector(":scope > .homepage-latest-card-content");
    const title = content && content.querySelector("h3");
    const description = content && content.querySelector("p");
    if (!image || !content || !title || !description) {
      throw new Error("Latest Articles card is missing its image/content/title/description structure");
    }

    const rect = (element) => {
      const r = element.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    return {
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      card: rect(card),
      image: rect(image),
      content: rect(content),
      title: rect(title),
      description: rect(description),
      titleOverflow: title.scrollWidth > title.clientWidth + 1,
      descriptionOverflow: description.scrollWidth > description.clientWidth + 1,
      cardCount: cards.length
    };
  });

  assert.ok(metrics.cardCount > 0, "Latest Articles should contain cards");
  assert.ok(metrics.documentWidth <= width + 1,
    width + "px viewport has horizontal page overflow: " + JSON.stringify(metrics));
  assert.ok(metrics.card.left >= -1 && metrics.card.right <= width + 1,
    width + "px card exceeds viewport: " + JSON.stringify(metrics));
  assert.ok(metrics.content.left >= metrics.card.left - 1 &&
    metrics.content.right <= metrics.card.right + 1,
    width + "px content escapes card bounds: " + JSON.stringify(metrics));
  assert.ok(metrics.title.left >= metrics.content.left - 1 &&
    metrics.title.right <= metrics.content.right + 1,
    width + "px title escapes content bounds: " + JSON.stringify(metrics));
  assert.ok(metrics.description.left >= metrics.content.left - 1 &&
    metrics.description.right <= metrics.content.right + 1,
    width + "px description escapes content bounds: " + JSON.stringify(metrics));
  assert.equal(metrics.titleOverflow, false, width + "px title has horizontal text overflow");
  assert.equal(metrics.descriptionOverflow, false, width + "px description has horizontal text overflow");

  if (expectedDirection === "stacked") {
    assert.ok(metrics.image.bottom <= metrics.content.top + 2,
      width + "px card image should be above text: " + JSON.stringify(metrics));
  } else {
    assert.ok(metrics.image.left < metrics.content.left,
      width + "px desktop card image should be left of text: " + JSON.stringify(metrics));
    assert.ok(Math.abs(metrics.image.top - metrics.content.top) < 80,
      width + "px desktop image/text alignment is unexpectedly far apart: " + JSON.stringify(metrics));
  }

  console.log("PASS: " + width + "px responsive card layout", JSON.stringify({
    cards: metrics.cardCount,
    cardWidth: Math.round(metrics.card.width),
    image: [Math.round(metrics.image.width), Math.round(metrics.image.height)],
    contentWidth: Math.round(metrics.content.width)
  }));
}

(async () => {
  if (!fs.existsSync(path.join(root, "index.html")) ||
      !fs.existsSync(path.join(root, "dist", "output.css"))) {
    throw new Error("Run npm run build before the browser layout test.");
  }

  const { server, url } = await startServer();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
    await page.route("**/*", route => {
      if (route.request().url().startsWith(url)) return route.continue();
      return route.abort();
    });

    const response = await page.goto(url, { waitUntil: "networkidle" });
    assert.equal(response.status(), 200, "Homepage should load from the local build server");
    await page.evaluate(() => document.fonts.ready);

    const card = page.locator("main article.homepage-latest-card").first();
    await card.waitFor({ state: "visible" });
    await page.evaluate(() => {
      const target = document.querySelector("main article.homepage-latest-card");
      const title = target.querySelector(".homepage-latest-card-content h3");
      const description = target.querySelector(".homepage-latest-card-content p");
      title.textContent = "EXTREMELYLONGUNBROKENWORD".repeat(12);
      description.textContent = "https://matrixqr.example/" + "verylongpathsegmentwithoutbreaks".repeat(10);
    });

    for (const width of [320, 360, 390, 430]) {
      await inspectLayout(page, width, "stacked");
    }
    await inspectLayout(page, 1280, "horizontal");
    await inspectLayout(page, 1440, "horizontal");
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
