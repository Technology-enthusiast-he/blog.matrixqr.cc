function injectSiteSponsor() {
    if (document.querySelector("[data-site-sponsor]")) return;

    const footer = document.querySelector("footer");
    if (!footer || !footer.parentNode) return;

    const articleLayout = document.querySelector("main.max-w-4xl, main[class*='max-w-4xl']");
    const contentWidth = articleLayout ? "max-w-4xl" : "max-w-7xl";

    const section = document.createElement("section");
    section.className = "w-full pb-6";
    section.setAttribute("data-site-sponsor", "true");
    section.setAttribute("aria-label", "Sponsor");

    const wrapper = document.createElement("div");
    wrapper.className = contentWidth + " mx-auto px-6 flex justify-end";

    const container = document.createElement("div");
    container.className = "w-full lg:w-[calc(33.333333%_-_2rem)] rounded-2xl border border-slate-800/80 bg-[#080d1a]/70 px-5 py-4 sm:px-6";

    const link = document.createElement("a");
    link.href = "https://replikasaatblog.com/";
    link.target = "_blank";
    link.rel = "sponsored noopener noreferrer";
    link.className = "inline-flex items-center gap-3 text-sm font-semibold text-cyan-300 hover:text-cyan-200 transition-colors";

    const accent = document.createElement("span");
    accent.setAttribute("aria-hidden", "true");
    accent.className = "h-7 w-1 rounded-full bg-cyan-300";
    link.append(accent, document.createTextNode("Sponsor"));

    container.append(link);
    wrapper.append(container);
    section.append(wrapper);
    footer.parentNode.insertBefore(section, footer);
}

document.addEventListener("DOMContentLoaded", () => {
    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    // Most pages receive server-generated sponsor markup during the build.
    // This fallback covers the protected article without changing its source file.
    injectSiteSponsor();

    console.log("MatrixQR Blog Loaded Successfully.");
});
