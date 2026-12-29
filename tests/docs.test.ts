import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IstanbulAPI } from "../src/index.js";

const NAMESPACES = ["ckan", "ispark", "metro", "iett", "havaKalitesi", "trafik"] as const;
const api = new IstanbulAPI();
const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const endpoints = read("docs/ENDPOINTS.md");
const landing = read("site/index.html");

describe("Dokümantasyon ve IstanbulAPI uyumu", () => {
    it.each(NAMESPACES)("%s metotları referansta ve tanıtım sayfasında eksiksiz listelenir", (namespace) => {
        const methods = Object.keys(api[namespace]).sort();

        const section = endpoints.split(`## \`api.${namespace}\``)[1].split("\n## ")[0];
        const documented = Array.from(section.matchAll(/^\| `(\w+)\(/gm), (match) => match[1]);
        expect(documented.sort()).toEqual(methods);

        const panel = landing.split(`data-service="${namespace}"`)[1].split("</section>")[0];
        const listed = Array.from(panel.matchAll(/<li>(\w+)<\/li>/g), (match) => match[1]);
        expect(listed.sort()).toEqual(methods);
    });

    it("toplam metot sayısı metinlerde güncel", () => {
        const total = NAMESPACES.reduce((sum, namespace) => sum + Object.keys(api[namespace]).length, 0);
        expect(landing).toContain(`${total} metot`);
        expect(endpoints).toContain(`${total} metot`);
    });
});
