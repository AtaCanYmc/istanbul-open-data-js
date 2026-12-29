import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const docsDir = path.join(rootDir, "docs");
const siteDir = path.join(rootDir, "site");
const siteUrl = "https://atacanymc.github.io/istanbul-open-data-js";
const repoUrl = "https://github.com/AtaCanYmc/istanbul-open-data-js";
const packageVersion = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8")).version;

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function renderInline(text) {
    let out = escapeHtml(text);
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
        const mapped = href
            .replace(/^docs\/(ENDPOINTS|EXAMPLES|CLI|MCP)\.md$/, "$1.html")
            .replace(/^(ENDPOINTS|EXAMPLES|CLI|MCP)\.md$/, "$1.html");
        const external = /^https?:\/\//.test(mapped);
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${mapped}"${attrs}>${label}</a>`;
    });
    return out;
}

function markdownToHtml(md) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const html = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];

        if (line.trim() === "") {
            i += 1;
            continue;
        }

        if (line.startsWith("```")) {
            const lang = line.slice(3).trim();
            const codeLines = [];
            i += 1;
            while (i < lines.length && !lines[i].startsWith("```")) {
                codeLines.push(lines[i]);
                i += 1;
            }
            i += 1;
            const cls = lang ? ` class="language-${escapeHtml(lang)}"` : "";
            html.push(`<pre><code${cls}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
            continue;
        }

        const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const raw = headingMatch[2].trim();
            const id = raw
                .toLowerCase()
                .replace(/[^a-z0-9çğıöşü\s-]/gi, "")
                .trim()
                .replace(/\s+/g, "-");
            html.push(`<h${level} id="${id}">${renderInline(raw)}</h${level}>`);
            i += 1;
            continue;
        }

        if (line.trim().startsWith("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|/.test(lines[i + 1])) {
            const parseRow = (r) =>
                r
                    .trim()
                    .replace(/^\|/, "")
                    .replace(/\|$/, "")
                    .split("|")
                    .map((c) => c.trim());
            const headers = parseRow(line);
            i += 2;
            const rows = [];
            while (i < lines.length && lines[i].trim().startsWith("|")) {
                rows.push(parseRow(lines[i]));
                i += 1;
            }
            html.push(
                `<div class="table-wrap"><table><thead><tr>${headers
                    .map((h) => `<th>${renderInline(h)}</th>`)
                    .join("")}</tr></thead><tbody>${rows
                    .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join("")}</tr>`)
                    .join("")}</tbody></table></div>`,
            );
            continue;
        }

        if (/^\s*[-*]\s+/.test(line)) {
            const items = [];
            while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
                items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*]\s+/, ""))}</li>`);
                i += 1;
            }
            html.push(`<ul>${items.join("")}</ul>`);
            continue;
        }

        const paraLines = [];
        while (
            i < lines.length &&
            lines[i].trim() !== "" &&
            !lines[i].startsWith("#") &&
            !lines[i].startsWith("```") &&
            !lines[i].trim().startsWith("|") &&
            !/^\s*[-*]\s+/.test(lines[i])
        ) {
            paraLines.push(lines[i].trim());
            i += 1;
        }
        html.push(`<p>${renderInline(paraLines.join(" "))}</p>`);
    }

    return html.join("\n");
}

function renderLayout({ title, description, activePage, canonicalPath, content }) {
    const canonicalUrl = `${siteUrl}/${canonicalPath}`;
    return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <script>
    try {
      const stored = localStorage.getItem("color-scheme");
      if (stored) {
        document.querySelector('meta[name="color-scheme"]').content = stored;
        document.documentElement.setAttribute("data-theme", stored);
        document.documentElement.style.colorScheme = stored;
      }
    } catch (e) {}
  </script>
  <title>${escapeHtml(title)} — istanbul-open-data-js</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${canonicalUrl}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(title)} — istanbul-open-data-js">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${siteUrl}/assets/logo.svg">
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header">
    <div class="container nav-wrapper">
      <a href="index.html" class="brand-link">
        <img src="assets/logo.svg" alt="istanbul-open-data-js logo" width="32" height="32">
        <span>istanbul-open-data-js</span>
        <span class="version-pill">v${packageVersion}</span><!-- x-release-please-version -->
      </a>
      <nav class="nav-menu" aria-label="Ana Gezinti">
        <a href="index.html#playground" class="nav-link ${activePage === "home" ? "active" : ""}">Canlı Demo</a>
        <a href="docs/" class="nav-link">MkDocs</a>
        <a href="ENDPOINTS.html" class="nav-link ${activePage === "endpoints" ? "active" : ""}">Uç Noktalar</a>
        <a href="EXAMPLES.html" class="nav-link ${activePage === "examples" ? "active" : ""}">Örnekler</a>
        <a href="CLI.html" class="nav-link ${activePage === "cli" ? "active" : ""}">CLI</a>
        <a href="MCP.html" class="nav-link ${activePage === "mcp" ? "active" : ""}">MCP</a>
      </nav>
      <div class="header-actions">
        <button type="button" id="theme-toggle" class="theme-toggle-btn" aria-label="Temayı değiştir">Tema</button>
        <a href="${repoUrl}" class="btn-github" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </div>
  </header>

  <main>${content}</main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <strong>istanbul-open-data-js</strong> · Apache-2.0 Lisansı
        <p class="footer-note">İstanbul Büyükşehir Belediyesi ile resmi bağlantısı bulunmayan açık kaynak topluluk projesidir.</p>
      </div>
      <div class="footer-links">
        <a href="docs/">MkDocs</a>
        <a href="ENDPOINTS.html">Uç Noktalar</a>
        <a href="CLI.html">CLI</a>
        <a href="MCP.html">MCP</a>
        <a href="llms.txt">llms.txt</a>
        <a href="${repoUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </div>
  </footer>
  <script src="app.js"></script>
</body>
</html>`;
}

function buildIndexHtml() {
    const content = `
  <section class="hero">
    <div class="container hero-grid">
      <div>
        <div class="eyebrow">İBB Açık Veri · TypeScript ESM · CLI · MCP</div>
        <h1>İstanbul açık verisi için tek tip istemci, terminal aracı ve MCP sunucusu.</h1>
        <p class="hero-lead">
          <code>data.ibb.gov.tr</code> (597+ CKAN veri seti) ve <code>api.ibb.gov.tr</code> canlı servislerini
          (İSPARK, Metro İstanbul, İETT SOAP, Hava Kalitesi, TKM Trafik) önbellek, yeniden deneme ve şema doğrulama ile kullanın.
        </p>
        <div class="hero-actions">
          <a href="#playground" class="btn-primary">Canlı CKAN Demosu</a>
          <a href="docs/" class="btn-secondary">MkDocs Dokümantasyon</a>
          <a href="ENDPOINTS.html" class="btn-secondary">Uç Nokta Referansı</a>
        </div>
        <div class="install-box">
          <code id="install-cmd">git clone ${repoUrl}.git && cd istanbul-open-data-js && npm install && npm run build</code>
          <button type="button" class="copy-btn" data-copy-target="install-cmd">Kopyala</button>
        </div>
      </div>
      <div class="hero-card">
        <div class="stat-grid">
          <div class="stat-item"><span class="stat-val">597+</span><span class="stat-label">İBB CKAN Veri Seti</span></div>
          <div class="stat-item"><span class="stat-val">6</span><span class="stat-label">Servis Ad Alanı</span></div>
          <div class="stat-item"><span class="stat-val">6</span><span class="stat-label">MCP Aracı</span></div>
          <div class="stat-item"><span class="stat-val">0</span><span class="stat-label">API Anahtarı Gereksinimi</span></div>
        </div>
        <pre class="mini-code"><code>import { IstanbulAPI, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({ cache: true, retry: true });
const trafik = await api.trafik.getTrafikIndeksi();
const parklar = await api.ispark.getParklar();
const geojson = toGeoJSON(parklar);</code></pre>
      </div>
    </div>
  </section>

  <section id="playground" class="section">
    <div class="container">
      <h2>Canlı İBB CKAN Arama Demosu</h2>
      <p class="section-lead">Tarayıcıdan doğrudan <code>data.ibb.gov.tr/api/3/action/package_search</code> ucuna JSONP ile canlı sorgu gönderin.</p>
      <div class="playground-box">
        <form id="ckan-form" class="playground-controls">
          <input type="text" id="ckan-query" value="iski" placeholder="Örn: iski, ispark, iett, metro, wifi..." aria-label="Veri seti arama terimi">
          <button type="submit" class="btn-primary">Sorgula</button>
        </form>
        <div class="preset-chips">
          <button type="button" class="chip" data-query="iski">İSKİ</button>
          <button type="button" class="chip" data-query="ispark">İSPARK</button>
          <button type="button" class="chip" data-query="iett">İETT</button>
          <button type="button" class="chip" data-query="metro">Metro</button>
          <button type="button" class="chip" data-query="wifi">İBB WiFi</button>
          <button type="button" class="chip" data-query="deprem">Deprem</button>
        </div>
        <div id="ckan-status" class="playground-status">Hazır. Bir terim seçin veya arama yapın.</div>
        <div id="ckan-results" class="playground-results"></div>
      </div>
    </div>
  </section>

  <section id="features" class="section section-alt">
    <div class="container">
      <h2>Servisler ve Kararlılık Katmanı</h2>
      <div class="feature-grid">
        <article class="feature-card">
          <h3>İBB CKAN v3 + Query Builder</h3>
          <p>597+ veri seti, 57 kurum ve Datastore tabloları üzerinde akıcı sorgulama, sayfalama ve NDJSON akışı.</p>
        </article>
        <article class="feature-card">
          <h3>İSPARK, Metro, Trafik ve Hava Kalitesi</h3>
          <p>Anlık otopark boş kapasiteleri, raylı sistem hatları, TKM trafik yoğunluk indeksi ve AQI ölçümleri.</p>
        </article>
        <article class="feature-card">
          <h3>Bağımlılıksız İETT SOAP 1.1</h3>
          <p>Harici XML kütüphanesi gerektirmeden hat, durak, anlık filo konumu, sefer saatleri ve duyurular.</p>
        </article>
        <article class="feature-card">
          <h3>Kararlılık ve Gözlemlenebilirlik</h3>
          <p>MemoryCache, Retry-After destekli üstel geri çekilme, AbortSignal, zaman aşımı, şema doğrulama ve <code>checkApiHealth</code>.</p>
        </article>
        <article class="feature-card">
          <h3>Terminal CLI (<code>istanbul-cli</code>)</h3>
          <p><code>search</code>, <code>inspect</code>, <code>datastore</code>, <code>stats</code>, <code>ispark</code>, <code>trafik</code>, <code>health</code> ve kabuk tamamlama.</p>
        </article>
        <article class="feature-card">
          <h3>MCP Sunucusu (<code>istanbul-mcp</code>)</h3>
          <p>Claude Desktop, Cursor ve diğer yapay zeka istemcileri için güvenli, boyut sınırlı 6 stdio aracı.</p>
        </article>
      </div>
    </div>
  </section>`;

    return renderLayout({
        title: "Ana Sayfa",
        description: "İstanbul Büyükşehir Belediyesi Açık Veri API'leri için TypeScript istemcisi, CLI ve MCP sunucusu.",
        activePage: "home",
        canonicalPath: "",
        content,
    });
}

const stylesCss = `:root {
  color-scheme: light dark;
  --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --bg-page: light-dark(#f8fafc, #07101e);
  --bg-surface: light-dark(#ffffff, #0d1a2e);
  --bg-elevated: light-dark(#f1f5f9, #132540);
  --border: light-dark(#e2e8f0, #1e3656);
  --text: light-dark(#0f172a, #f8fafc);
  --text-muted: light-dark(#475569, #94a3b8);
  --brand: light-dark(#0284c7, #38bdf8);
  --accent: light-dark(#e11d48, #fb7185);
  --code-bg: light-dark(#0b1322, #050a12);
  --code-text: #e2e8f0;
}
* { box-sizing: border-box; }
html, body {
  max-width: 100%;
  overflow-x: clip;
}
body {
  margin: 0;
  font-family: var(--font-sans);
  background: var(--bg-page);
  color: var(--text);
  line-height: 1.6;
}
img { max-width: 100%; height: auto; }
a { color: var(--brand); text-decoration: none; }
a:hover { text-decoration: underline; }
code, pre { font-family: var(--font-mono); }
code { background: var(--bg-elevated); padding: 0.12rem 0.35rem; border-radius: 5px; font-size: 0.88em; overflow-wrap: anywhere; }
pre { background: var(--code-bg); color: var(--code-text); padding: 1rem 1.2rem; border-radius: 10px; overflow-x: auto; max-width: 100%; border: 1px solid var(--border); }
pre code { background: transparent; padding: 0; color: inherit; font-size: 0.85rem; overflow-wrap: normal; }
.container { width: 100%; max-width: 1120px; margin: 0 auto; padding: 0 1.25rem; }

.site-header {
  position: sticky; top: 0; z-index: 20;
  background: color-mix(in srgb, var(--bg-surface) 88%, transparent);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
}
.nav-wrapper { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 64px; flex-wrap: wrap; padding: 0.5rem 0; }
.brand-link { display: inline-flex; align-items: center; gap: 0.6rem; font-weight: 800; color: var(--text); text-decoration: none; }
.version-pill { font-size: 0.72rem; font-family: var(--font-mono); background: var(--bg-elevated); color: var(--brand); padding: 0.15rem 0.45rem; border-radius: 999px; border: 1px solid var(--border); }
.nav-menu { display: flex; gap: 1rem; flex-wrap: wrap; }
.nav-link { color: var(--text-muted); font-weight: 600; font-size: 0.92rem; }
.nav-link.active, .nav-link:hover { color: var(--text); text-decoration: none; }
.header-actions { display: flex; align-items: center; gap: 0.6rem; }
.theme-toggle-btn, .btn-github, .copy-btn, .chip {
  cursor: pointer; border: 1px solid var(--border); background: var(--bg-elevated); color: var(--text);
  border-radius: 8px; padding: 0.42rem 0.8rem; font-size: 0.85rem; font-weight: 600; font-family: inherit;
}
.btn-github:hover, .theme-toggle-btn:hover, .chip:hover { border-color: var(--brand); text-decoration: none; }

.hero { padding: 3.5rem 0 2.5rem; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr); gap: 2rem; align-items: center; }
.hero-grid > * { min-width: 0; }
.eyebrow { font-family: var(--font-mono); font-size: 0.8rem; color: var(--accent); font-weight: 600; margin-bottom: 0.75rem; }
.hero h1 { font-size: clamp(1.75rem, 3.6vw, 2.75rem); line-height: 1.15; margin: 0 0 1rem; }
.hero-lead { color: var(--text-muted); font-size: 1.05rem; margin: 0 0 1.5rem; }
.hero-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
.btn-primary {
  display: inline-block; background: var(--brand); color: #ffffff; border: none; border-radius: 8px;
  padding: 0.65rem 1.15rem; font-weight: 700; font-size: 0.92rem; cursor: pointer;
}
.btn-primary:hover { opacity: 0.92; text-decoration: none; }
.btn-secondary {
  display: inline-block; background: var(--bg-surface); color: var(--text); border: 1px solid var(--border);
  border-radius: 8px; padding: 0.65rem 1.15rem; font-weight: 700; font-size: 0.92rem;
}
.install-box {
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; max-width: 100%;
  background: var(--bg-surface); border: 1px solid var(--border); border-radius: 10px; padding: 0.6rem 0.8rem;
}
.install-box code { flex: 1; min-width: 0; background: transparent; overflow-x: auto; white-space: nowrap; overflow-wrap: normal; font-size: 0.8rem; }
.install-box .copy-btn { flex-shrink: 0; }
.hero-card { background: var(--bg-surface); border: 1px solid var(--border); border-radius: 14px; padding: 1.25rem; min-width: 0; max-width: 100%; }
.stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 1rem; }
.stat-item { background: var(--bg-elevated); border-radius: 10px; padding: 0.75rem; }
.stat-val { display: block; font-size: 1.35rem; font-weight: 800; color: var(--brand); }
.stat-label { font-size: 0.78rem; color: var(--text-muted); }
.mini-code { margin: 0; }

.section { padding: 2.75rem 0; }
.section-alt { background: var(--bg-surface); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.section h2 { font-size: 1.6rem; margin: 0 0 0.5rem; }
.section-lead { color: var(--text-muted); margin: 0 0 1.25rem; }

.playground-box { background: var(--bg-surface); border: 1px solid var(--border); border-radius: 14px; padding: 1.25rem; max-width: 100%; }
.playground-controls { display: flex; gap: 0.6rem; margin-bottom: 0.8rem; flex-wrap: wrap; }
.playground-controls input {
  flex: 1 1 200px; min-width: 0; padding: 0.65rem 0.9rem; border-radius: 8px; border: 1px solid var(--border);
  background: var(--bg-page); color: var(--text); font-size: 0.95rem; font-family: inherit;
}
.preset-chips { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 1rem; }
.playground-status { font-size: 0.88rem; color: var(--text-muted); margin-bottom: 0.8rem; font-family: var(--font-mono); }
.playground-results { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: 0.85rem; }
.result-card { background: var(--bg-page); border: 1px solid var(--border); border-radius: 10px; padding: 0.9rem; min-width: 0; }
.result-card h4 { margin: 0 0 0.35rem; font-size: 0.98rem; }
.result-meta { font-size: 0.78rem; color: var(--text-muted); font-family: var(--font-mono); overflow-wrap: anywhere; }

.feature-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(270px, 100%), 1fr)); gap: 1rem; margin-top: 1.25rem; }
.feature-card { background: var(--bg-page); border: 1px solid var(--border); border-radius: 12px; padding: 1.15rem; min-width: 0; }
.feature-card h3 { margin: 0 0 0.45rem; font-size: 1.05rem; }
.feature-card p { margin: 0; color: var(--text-muted); font-size: 0.92rem; }

.doc-article { width: 100%; max-width: 900px; padding: 2.25rem 0 3.5rem; }
.doc-article h1 { font-size: clamp(1.6rem, 3vw, 2rem); margin-top: 0; }
.doc-article h2 { margin-top: 2rem; padding-bottom: 0.4rem; border-bottom: 1px solid var(--border); }
.table-wrap { width: 100%; max-width: 100%; overflow-x: auto; margin: 1rem 0; }
table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
th, td { text-align: left; padding: 0.65rem 0.8rem; border-bottom: 1px solid var(--border); }
th { background: var(--bg-elevated); font-weight: 700; }

.site-footer { padding: 2rem 0; border-top: 1px solid var(--border); font-size: 0.88rem; }
.footer-inner { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
.footer-note { margin: 0.25rem 0 0; color: var(--text-muted); font-size: 0.82rem; }
.footer-links { display: flex; gap: 1rem; flex-wrap: wrap; }

@media (max-width: 900px) {
  .hero { padding: 2.25rem 0 2rem; }
  .hero-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 520px) {
  .container { padding: 0 0.9rem; }
  .stat-grid { grid-template-columns: minmax(0, 1fr); }
}
`;

const appJs = `(function () {
  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "dark";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      document.documentElement.style.colorScheme = next;
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.content = next;
      try { localStorage.setItem("color-scheme", next); } catch (e) {}
    });
  }

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.getAttribute("data-copy-target"));
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent || "");
        const prev = btn.textContent;
        btn.textContent = "Kopyalandı";
        setTimeout(() => { btn.textContent = prev; }, 1500);
      } catch (e) {}
    });
  });

  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const cb = "__ibb_demo_" + Date.now() + "_" + Math.floor(Math.random() * 1e6);
      const script = document.createElement("script");
      const timer = setTimeout(() => { cleanup(); reject(new Error("Zaman aşımı")); }, 10000);
      function cleanup() {
        clearTimeout(timer);
        delete window[cb];
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[cb] = (data) => { cleanup(); resolve(data); };
      script.onerror = () => { cleanup(); reject(new Error("Bağlantı hatası")); };
      script.src = url + (url.includes("?") ? "&" : "?") + "callback=" + cb;
      document.head.appendChild(script);
    });
  }

  const form = document.getElementById("ckan-form");
  const input = document.getElementById("ckan-query");
  const statusEl = document.getElementById("ckan-status");
  const resultsEl = document.getElementById("ckan-results");

  async function runSearch(query) {
    if (!statusEl || !resultsEl) return;
    statusEl.textContent = "data.ibb.gov.tr sorgulanıyor: " + query + "...";
    resultsEl.innerHTML = "";
    try {
      const url = "https://data.ibb.gov.tr/api/3/action/package_search?rows=6&q=" + encodeURIComponent(query);
      const data = await jsonp(url);
      if (!data || !data.success) throw new Error("CKAN yanıtı geçersiz");
      const items = data.result.results || [];
      statusEl.textContent = "Toplam " + data.result.count + " veri seti bulundu (ilk " + items.length + " gösteriliyor).";
      if (items.length === 0) {
        resultsEl.innerHTML = "<p>Eşleşen veri seti bulunamadı.</p>";
        return;
      }
      items.forEach((pkg) => {
        const card = document.createElement("div");
        card.className = "result-card";
        const title = document.createElement("h4");
        const link = document.createElement("a");
        link.href = "https://data.ibb.gov.tr/dataset/" + encodeURIComponent(pkg.name);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = pkg.title || pkg.name;
        title.appendChild(link);
        const meta = document.createElement("div");
        meta.className = "result-meta";
        meta.textContent = pkg.name + " · " + (pkg.num_resources || 0) + " kaynak";
        card.appendChild(title);
        card.appendChild(meta);
        resultsEl.appendChild(card);
      });
    } catch (err) {
      statusEl.textContent = "Hata: " + (err && err.message ? err.message : String(err));
    }
  }

  if (form && input) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) runSearch(q);
    });
    document.querySelectorAll(".chip[data-query]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const q = chip.getAttribute("data-query") || "";
        input.value = q;
        runSearch(q);
      });
    });
  }
})();
`;

function main() {
    fs.mkdirSync(path.join(siteDir, "assets"), { recursive: true });
    fs.copyFileSync(path.join(rootDir, "assets", "logo.svg"), path.join(siteDir, "assets", "logo.svg"));
    fs.writeFileSync(path.join(siteDir, "styles.css"), stylesCss, "utf8");
    fs.writeFileSync(path.join(siteDir, "app.js"), appJs, "utf8");
    fs.writeFileSync(path.join(siteDir, "index.html"), buildIndexHtml(), "utf8");

    const docPages = [
        { file: "ENDPOINTS.md", out: "ENDPOINTS.html", title: "Uç Nokta Referansı", active: "endpoints" },
        { file: "EXAMPLES.md", out: "EXAMPLES.html", title: "Kod Örnekleri", active: "examples" },
        { file: "CLI.md", out: "CLI.html", title: "CLI Kılavuzu", active: "cli" },
        { file: "MCP.md", out: "MCP.html", title: "MCP Sunucusu Rehberi", active: "mcp" },
    ];

    for (const page of docPages) {
        const md = fs.readFileSync(path.join(docsDir, page.file), "utf8");
        const body = `<div class="container"><article class="doc-article">${markdownToHtml(md)}</article></div>`;
        const html = renderLayout({
            title: page.title,
            description: `${page.title} — istanbul-open-data-js`,
            activePage: page.active,
            canonicalPath: page.out,
            content: body,
        });
        fs.writeFileSync(path.join(siteDir, page.out), html, "utf8");
    }

    const llmsTxt = `# istanbul-open-data-js (v${packageVersion})

> TypeScript/JavaScript client, CLI, and MCP server for Istanbul Metropolitan Municipality (IBB) Open Data APIs.

## Primary Sources
- Portal (CKAN v3): https://data.ibb.gov.tr/api/3/action/
- Live Services (REST & SOAP): https://api.ibb.gov.tr/

## Documentation
- Home: ${siteUrl}/
- MkDocs Portal: ${siteUrl}/docs/
- Endpoints: ${siteUrl}/ENDPOINTS.html
- CLI: ${siteUrl}/CLI.html
- MCP: ${siteUrl}/MCP.html
- Examples: ${siteUrl}/EXAMPLES.html
- Repository: ${repoUrl}
`;
    fs.writeFileSync(path.join(siteDir, "llms.txt"), llmsTxt, "utf8");

    const robotsTxt = `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`;
    fs.writeFileSync(path.join(siteDir, "robots.txt"), robotsTxt, "utf8");

    const urls = ["", "docs/", "ENDPOINTS.html", "EXAMPLES.html", "CLI.html", "MCP.html"];
    const sitemapXml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls.map((u) => `  <url><loc>${siteUrl}/${u}</loc></url>`).join("\n") +
        `\n</urlset>\n`;
    fs.writeFileSync(path.join(siteDir, "sitemap.xml"), sitemapXml, "utf8");

    console.log(`Site generated in ${siteDir} (v${packageVersion})`);
}

main();
