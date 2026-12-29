const root = document.documentElement;
root.classList.add("js");

// Tema
const themeButton = document.getElementById("theme");
const prefersDark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (root.style.colorScheme ? root.style.colorScheme === "dark" : prefersDark.matches);
const labelTheme = () => (themeButton.textContent = isDark() ? "Açık tema" : "Koyu tema");
themeButton.hidden = false;
labelTheme();
prefersDark.addEventListener("change", labelTheme);
themeButton.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.style.colorScheme = next;
    try {
        localStorage.setItem("color-scheme", next);
    } catch {}
    labelTheme();
});

// Kopyalama
for (const button of document.querySelectorAll("[data-copy]")) {
    button.addEventListener("click", async () => {
        const source = document.getElementById(button.dataset.copy);
        try {
            await navigator.clipboard.writeText(source.textContent);
            button.textContent = "Kopyalandı";
        } catch {
            getSelection().selectAllChildren(source);
            button.textContent = "Seçildi";
        }
        setTimeout(() => (button.textContent = "Kopyala"), 1500);
    });
}

// Köprü: her askı, HTML'deki bir metot satırına karşılık gelir.
const services = document.getElementById("services");
const panels = [...services.querySelectorAll("[data-service]")];
const methods = [...services.querySelectorAll("li")];
const hangers = document.getElementById("hangers");
const cable = document.querySelector("#bridge .cable");
const cableLength = cable.getTotalLength();

function cableHeight(x) {
    let low = 0;
    let high = cableLength;
    for (let i = 0; i < 20; i += 1) {
        const middle = (low + high) / 2;
        if (cable.getPointAtLength(middle).x < x) low = middle;
        else high = middle;
    }
    return cable.getPointAtLength(low).y;
}

const lines = methods.map((method, index) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const x = ((index + 0.5) / methods.length) * 1200;
    line.setAttribute("x1", x);
    line.setAttribute("x2", x);
    line.setAttribute("y1", cableHeight(x));
    line.setAttribute("y2", 200);
    hangers.append(line);
    method.addEventListener("pointerenter", () => line.classList.add("hit"));
    method.addEventListener("pointerleave", () => line.classList.remove("hit"));
    return line;
});

const tablist = document.createElement("div");
tablist.className = "tabs";
tablist.setAttribute("role", "tablist");
tablist.setAttribute("aria-labelledby", "metotlar");
const tabs = panels.map((panel, index) => {
    const tab = document.createElement("button");
    const name = panel.querySelector("h3").firstChild.textContent.trim();
    tab.type = "button";
    tab.id = `tab-${panel.dataset.service}`;
    tab.textContent = `${name} ${panel.querySelectorAll("li").length}`;
    tab.setAttribute("role", "tab");
    panel.id = `panel-${panel.dataset.service}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.setAttribute("aria-controls", panel.id);
    tab.addEventListener("click", () => selectService(index));
    tab.addEventListener("keydown", (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (index + step + tabs.length) % tabs.length;
        selectService(next);
        tabs[next].focus();
    });
    return tab;
});
tablist.append(...tabs);
services.before(tablist);

function selectService(selected) {
    panels.forEach((panel, index) => {
        panel.hidden = index !== selected;
        tabs[index].setAttribute("aria-selected", String(index === selected));
        tabs[index].tabIndex = index === selected ? 0 : -1;
    });
    methods.forEach((method, index) => lines[index].classList.toggle("on", panels[selected].contains(method)));
}
selectService(1);

// Veri seti araması. data.ibb.gov.tr CORS başlığı vermediği için JSONP kullanılır.
const form = document.getElementById("search");
const input = document.getElementById("q");
const statusLine = document.getElementById("search-status");
const results = document.getElementById("search-results");
let latestSearch = 0;

function jsonp(url) {
    return new Promise((resolve, reject) => {
        const callback = `ibb_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
        const script = document.createElement("script");
        const finish = (settle, value) => {
            clearTimeout(timer);
            script.remove();
            // Geç gelen yanıt tanımsız fonksiyon hatası vermesin.
            window[callback] = () => delete window[callback];
            settle(value);
        };
        const timer = setTimeout(() => finish(reject, new Error("Portal 10 saniye içinde yanıt vermedi.")), 10_000);
        window[callback] = (data) => {
            finish(resolve, data);
            delete window[callback];
        };
        script.onerror = () => finish(reject, new Error("Portala bağlanılamadı."));
        script.src = `${url}&callback=${callback}`;
        document.head.append(script);
    });
}

function resultRow(dataset) {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = `https://data.ibb.gov.tr/dataset/${encodeURIComponent(dataset.name)}`;
    link.textContent = dataset.title || dataset.name;
    const title = document.createElement("div");
    title.append(link);
    const organization = document.createElement("span");
    organization.className = "org";
    organization.textContent = dataset.organization?.title ?? "";
    const formats = document.createElement("span");
    formats.className = "formats";
    formats.textContent = [...new Set((dataset.resources ?? []).map((r) => r.format).filter(Boolean))].join(", ");
    row.append(title, organization, formats);
    return row;
}

async function search(term) {
    const current = (latestSearch += 1);
    input.value = term;
    statusLine.textContent = `"${term}" için portal sorgulanıyor.`;
    results.replaceChildren();
    try {
        const url = `https://data.ibb.gov.tr/api/3/action/package_search?rows=6&q=${encodeURIComponent(term)}`;
        const data = await jsonp(url);
        if (current !== latestSearch) return;
        if (!data?.success) throw new Error("Portal geçersiz bir yanıt döndürdü.");
        const { count, results: datasets } = data.result;
        results.replaceChildren(...datasets.map(resultRow));
        statusLine.textContent = count
            ? `"${term}" için ${count} veri seti bulundu. İlk ${datasets.length} sonuç gösteriliyor.`
            : `"${term}" için sonuç yok. Daha kısa veya farklı bir terim deneyin.`;
    } catch (error) {
        if (current === latestSearch) statusLine.textContent = `${error.message} Biraz sonra yeniden deneyin.`;
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    const term = input.value.trim();
    if (term) search(term);
});
for (const button of form.querySelectorAll("[data-q]")) {
    button.addEventListener("click", () => search(button.dataset.q));
}
