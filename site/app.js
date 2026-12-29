(function () {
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
