#!/usr/bin/env node
import { Command, Option } from "commander";
import Table from "cli-table3";
import pc from "picocolors";
import { pathToFileURL } from "node:url";
import { IstanbulClient, RequestOptions } from "../client.js";
import { checkApiHealth } from "../common/monitoring/healthCheck.js";
import { ckan } from "../endpoints/ckan.js";
import { ispark } from "../endpoints/ispark.js";
import { trafik } from "../endpoints/trafik.js";
import { IstanbulAPI } from "../index.js";
import { PACKAGE_VERSION } from "../version.js";

export type OutputFormat = "table" | "json" | "csv" | "ndjson";

export const CLI_EXIT_CODES = {
    SUCCESS: 0,
    UPSTREAM_ERROR: 1,
    INVALID_ARGUMENTS: 2,
} as const;

class CliUsageError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "CliUsageError";
    }
}

function formatValue(val: unknown): string {
    const raw = typeof val === "object" && val !== null ? JSON.stringify(val) : String(val ?? "");
    const singleLine = raw.replace(/[\r\n\t]+/g, " ");
    return singleLine.length > 40 ? `${singleLine.slice(0, 37)}...` : singleLine;
}

function escapeCsvCell(value: unknown): string {
    if (value === null || value === undefined) {
        return "";
    }
    const raw = typeof value === "object" ? JSON.stringify(value) : String(value);
    if (/[",\r\n]/.test(raw)) {
        return `"${raw.replace(/"/g, '""')}"`;
    }
    return raw;
}

export function formatCsv(items: Record<string, unknown>[]): string {
    if (items.length === 0) {
        return "";
    }
    const keySet = new Set<string>();
    for (const item of items) {
        if (item && typeof item === "object") {
            for (const key of Object.keys(item)) {
                keySet.add(key);
            }
        }
    }
    const headers = Array.from(keySet);
    const lines: string[] = [headers.map(escapeCsvCell).join(",")];
    for (const item of items) {
        lines.push(headers.map((header) => escapeCsvCell(item?.[header])).join(","));
    }
    return lines.join("\n");
}

function parseInteger(value: string, option: string, allowZero = false): number {
    if (!/^\d+$/.test(value)) {
        throw new CliUsageError(`${option} ${allowZero ? "sıfır veya pozitif" : "pozitif"} bir tam sayı olmalıdır.`);
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || (allowZero ? parsed < 0 : parsed < 1)) {
        throw new CliUsageError(`${option} ${allowZero ? "sıfır veya pozitif" : "pozitif"} bir tam sayı olmalıdır.`);
    }
    return parsed;
}

function parseFilters(filters: string[] = []): Record<string, string> {
    const parsedFilters = Object.create(null) as Record<string, string>;
    for (const filter of filters) {
        const separator = filter.indexOf("=");
        const field = filter.slice(0, separator).trim();
        if (separator < 1 || !field || Object.prototype.hasOwnProperty.call(parsedFilters, field)) {
            throw new CliUsageError(
                `Geçersiz veya yinelenen filtre: '${filter}'. --filter alan=değer biçiminde olmalıdır.`,
            );
        }
        parsedFilters[field] = filter.slice(separator + 1);
    }
    return parsedFilters;
}

function printJson(value: unknown, compact: boolean): void {
    console.log(compact ? JSON.stringify(value) : JSON.stringify(value, null, 2));
}

function printCsv(items: Record<string, unknown>[]): void {
    console.log(formatCsv(items));
}

function printNdjson(items: unknown[]): void {
    for (const item of items) {
        console.log(JSON.stringify(item));
    }
}

function printTable(items: Record<string, any>[], emptyMessage: string): void {
    if (items.length === 0) {
        console.log(pc.yellow(emptyMessage));
        return;
    }

    const allKeys = Object.keys(items[0]);
    const keysToShow = allKeys.slice(0, 6);
    const table = new Table({
        head: keysToShow.map((key) => pc.bold(pc.magenta(key))),
        style: { head: [], border: ["cyan"] },
    });

    for (const item of items) {
        table.push(keysToShow.map((key) => formatValue(item[key])));
    }

    console.log(table.toString());
}

function outputFormatOption(): Option {
    return new Option("-f, --format <format>", "Çıktı biçimi")
        .choices(["table", "json", "csv", "ndjson"])
        .default("table");
}

function reportFailure(message: string, exitCode: number = CLI_EXIT_CODES.UPSTREAM_ERROR): void {
    console.error(pc.bold(pc.red("Hata: ")) + pc.red(message));
    process.exitCode = exitCode;
}

function handleCommandError(error: unknown): void {
    const code = error instanceof CliUsageError ? CLI_EXIT_CODES.INVALID_ARGUMENTS : CLI_EXIT_CODES.UPSTREAM_ERROR;
    const message = error instanceof Error ? error.message : String(error);
    reportFailure(message, code);
}

function generateCompletionScript(shell: string): string {
    const commands = "search inspect datastore stats ispark trafik health completion";
    const globalFlags = "--timeout --pretty --compact --version --help";
    switch (shell) {
        case "bash":
            return `# istanbul-cli bash completion
_istanbul_cli_completions() {
  local cur="\${COMP_WORDS[COMP_CWORD]}"
  if [[ \${COMP_CWORD} -eq 1 ]]; then
    COMPREPLY=( $(compgen -W "${commands} ${globalFlags}" -- "$cur") )
    return 0
  fi
}
complete -F _istanbul_cli_completions istanbul-cli`;
        case "zsh":
            return `#compdef istanbul-cli
_istanbul_cli() {
  local -a commands
  commands=(
    'search:Search the İBB CKAN dataset catalog'
    'inspect:Inspect a CKAN dataset and its resources'
    'datastore:Query records from a CKAN datastore resource'
    'stats:Summarize record counts and field distribution'
    'ispark:List İSPARK parking lots and live capacities'
    'trafik:Display live Istanbul traffic density index'
    'health:Check upstream İBB API availability, latency, and schema drift'
    'completion:Generate shell completion script'
  )
  _describe 'command' commands
}
compdef _istanbul_cli istanbul-cli`;
        case "fish":
            return `# istanbul-cli fish completion
complete -c istanbul-cli -f -n "__fish_use_subcommand" -a "${commands}"
complete -c istanbul-cli -n "__fish_seen_subcommand_from completion" -a "bash zsh fish"`;
        default:
            throw new CliUsageError(`Desteklenmeyen kabuk: '${shell}'. Desteklenen değerler: bash, zsh, fish.`);
    }
}

export function createProgram(
    clientFactory: () => IstanbulClient = () => new IstanbulClient(),
    signal?: AbortSignal,
): Command {
    const program = new Command();

    program
        .name("istanbul-cli")
        .description("Istanbul Open Data CLI")
        .version(PACKAGE_VERSION)
        .option("--timeout <ms>", "İstek zaman aşımı süresi (milisaniye)")
        .option("--pretty", "JSON çıktısını girintili biçimlendir (varsayılan)")
        .option("--compact", "JSON çıktısını tek satır sıkıştırılmış biçimde yazdır");

    const getRequestOptions = (): RequestOptions<any> | undefined => {
        const rawTimeout = program.opts<{ timeout?: string }>().timeout;
        const timeoutMs = rawTimeout !== undefined ? parseInteger(rawTimeout, "--timeout") : undefined;
        if (timeoutMs === undefined && !signal) {
            return undefined;
        }
        return {
            ...(timeoutMs !== undefined ? { timeoutMs } : {}),
            ...(signal ? { signal } : {}),
        };
    };

    const isCompactJson = (): boolean => {
        const opts = program.opts<{ pretty?: boolean; compact?: boolean }>();
        if (opts.pretty && opts.compact) {
            throw new CliUsageError("--pretty ve --compact seçenekleri aynı anda kullanılamaz.");
        }
        return opts.compact === true;
    };

    program
        .command("search")
        .description("İBB CKAN veri seti kataloğunda arama yapar.")
        .argument("<query>", "Arama terimi (örn. 'iett', 'ispark', 'iski')")
        .option("-l, --limit <number>", "Gösterilecek azami sonuç sayısı", "10")
        .option("--offset <number>", "Başlangıç sonuç indeksi", "0")
        .addOption(outputFormatOption())
        .action(async (query: string, options: { limit: string; offset: string; format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const limit = parseInteger(options.limit, "--limit");
                const offset = parseInteger(options.offset, "--offset", true);
                const result = await ckan(clientFactory()).searchPackages(
                    query,
                    { rows: limit, start: offset },
                    getRequestOptions(),
                );
                if (options.format === "json") {
                    printJson(result, compact);
                    return;
                }
                if (options.format === "csv") {
                    printCsv(
                        (result.results ?? []).map((pkg) => ({
                            id: pkg.id,
                            name: pkg.name,
                            title: pkg.title,
                            num_resources: pkg.num_resources,
                        })),
                    );
                    return;
                }
                if (options.format === "ndjson") {
                    printNdjson(result.results ?? []);
                    return;
                }
                console.log(
                    pc.green(`Toplam bulunan veri seti: ${result.count} (Gösterilen: ${result.results.length})\n`),
                );
                printTable(
                    result.results.map((pkg) => ({
                        slug: pkg.name,
                        baslik: pkg.title,
                        kaynaklar: pkg.num_resources,
                    })),
                    `"${query}" ile eşleşen veri seti bulunamadı.`,
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("inspect")
        .description("Belirli bir CKAN veri setini ve kaynaklarını görüntüler.")
        .argument("<dataset>", "Veri seti adı veya UUID")
        .addOption(outputFormatOption())
        .action(async (dataset: string, options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const pkg = await ckan(clientFactory()).getPackage(dataset, getRequestOptions());
                const resources = pkg.resources ?? [];
                if (options.format === "json") {
                    printJson(pkg, compact);
                    return;
                }
                if (options.format === "csv") {
                    printCsv(
                        resources.map((res) => ({
                            id: res.id,
                            name: res.name,
                            format: res.format,
                            datastore_active: res.datastore_active === true,
                            url: res.url,
                        })),
                    );
                    return;
                }
                if (options.format === "ndjson") {
                    printNdjson(resources);
                    return;
                }
                console.log(`${pc.bold("Veri Seti:")} ${pkg.title} (${pkg.name})`);
                if (pkg.organization?.title) {
                    console.log(`${pc.bold("Kurum:")} ${pkg.organization.title}`);
                }
                printTable(
                    resources.map((res) => ({
                        id: res.id,
                        ad: res.name,
                        format: res.format,
                        datastore: res.datastore_active ? "aktif" : "pasif",
                    })),
                    "Bu veri setinde kaynak bulunamadı.",
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("datastore")
        .description("CKAN Datastore kaynağından kayıtları sorgular.")
        .argument("<resource_id>", "CKAN Resource UUID")
        .option("-l, --limit <number>", "Kayıt limiti", "10")
        .option("--offset <number>", "Başlangıç kayıt indeksi", "0")
        .option("-q, --query <string>", "Tam metin araması")
        .option(
            "--filter <field=value>",
            "Alan filtresi (tekrarlanabilir)",
            (value: string, previous: string[]) => [...previous, value],
            [],
        )
        .addOption(outputFormatOption())
        .action(
            async (
                resourceId: string,
                options: { limit: string; offset: string; query?: string; filter: string[]; format: OutputFormat },
            ) => {
                if (!/^[a-zA-Z0-9_-]+$/.test(resourceId)) {
                    reportFailure("Geçersiz veya güvensiz resource_id formatı.", CLI_EXIT_CODES.INVALID_ARGUMENTS);
                    return;
                }
                try {
                    const compact = isCompactJson();
                    const limit = parseInteger(options.limit, "--limit");
                    const offset = parseInteger(options.offset, "--offset", true);
                    const filters = parseFilters(options.filter);
                    const result = await ckan(clientFactory()).searchDatastore(
                        resourceId,
                        {
                            limit,
                            offset,
                            ...(options.query ? { q: options.query } : {}),
                            ...(Object.keys(filters).length > 0 ? { filters } : {}),
                        },
                        getRequestOptions(),
                    );
                    if (options.format === "json") {
                        printJson(result, compact);
                        return;
                    }
                    if (options.format === "csv") {
                        printCsv(result.records ?? []);
                        return;
                    }
                    if (options.format === "ndjson") {
                        printNdjson(result.records ?? []);
                        return;
                    }
                    console.log(pc.green(`Toplam kayıt: ${result.total} (Gösterilen: ${result.records.length})\n`));
                    printTable(result.records, "Kayıt bulunamadı.");
                } catch (error) {
                    handleCommandError(error);
                }
            },
        );

    program
        .command("stats")
        .description("CKAN Datastore kaynağı için kayıt sayısı, alan şeması ve opsiyonel alan dağılımını özetler.")
        .argument("<resource_id>", "CKAN Resource UUID")
        .option("--by <field>", "Dağılım hesaplanacak alan adı")
        .option("-l, --limit <number>", "Analiz edilecek azami örnek kayıt", "1000")
        .addOption(outputFormatOption())
        .action(async (resourceId: string, options: { by?: string; limit: string; format: OutputFormat }) => {
            if (!/^[a-zA-Z0-9_-]+$/.test(resourceId)) {
                reportFailure("Geçersiz veya güvensiz resource_id formatı.", CLI_EXIT_CODES.INVALID_ARGUMENTS);
                return;
            }
            try {
                const compact = isCompactJson();
                const limit = parseInteger(options.limit, "--limit");
                const groupField = options.by?.trim() || undefined;
                const result = await ckan(clientFactory()).searchDatastore<Record<string, unknown>>(
                    resourceId,
                    { limit: groupField ? limit : 0 },
                    getRequestOptions(),
                );
                const fields = (result.fields ?? []).map((f) => ({ id: f.id, type: f.type }));
                const records = result.records ?? [];
                let breakdown: { value: string; count: number }[] | undefined;

                if (groupField) {
                    const counts = new Map<string, number>();
                    for (const record of records) {
                        const raw = record[groupField];
                        const key =
                            raw === null || raw === undefined || String(raw).trim() === ""
                                ? "(boş)"
                                : String(raw).trim();
                        counts.set(key, (counts.get(key) ?? 0) + 1);
                    }
                    breakdown = Array.from(counts.entries())
                        .map(([value, count]) => ({ value, count }))
                        .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
                }

                const summary = {
                    resource_id: resourceId,
                    total: result.total,
                    sampled: records.length,
                    field_count: fields.length,
                    fields,
                    ...(groupField ? { group_by: groupField, breakdown } : {}),
                };

                if (options.format === "json") {
                    printJson(summary, compact);
                    return;
                }
                if (options.format === "csv") {
                    printCsv(breakdown ?? fields);
                    return;
                }
                if (options.format === "ndjson") {
                    printNdjson(breakdown ?? fields);
                    return;
                }
                console.log(`${pc.bold("Resource:")} ${resourceId}`);
                console.log(`${pc.bold("Total Records:")} ${result.total}`);
                console.log(`${pc.bold("Fields:")} ${fields.map((f) => f.id).join(", ") || "-"}`);
                if (breakdown) {
                    printTable(breakdown, "Kayıt bulunamadı.");
                }
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("ispark")
        .description("İSPARK otoparklarını ve anlık boş kapasitelerini listeler.")
        .option("-d, --district <ilce>", "İlçe adına göre filtrele")
        .option("-l, --limit <number>", "Gösterilecek kayıt limiti", "15")
        .addOption(outputFormatOption())
        .action(async (options: { district?: string; limit: string; format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const limit = parseInteger(options.limit, "--limit");
                let parks = await ispark(clientFactory()).getParklar(getRequestOptions());
                if (options.district) {
                    const needle = options.district.toLocaleLowerCase("tr-TR");
                    parks = parks.filter((p) => p.district?.toLocaleLowerCase("tr-TR").includes(needle));
                }
                const sliced = parks.slice(0, limit);
                if (options.format === "json") {
                    printJson(sliced, compact);
                    return;
                }
                if (options.format === "csv") {
                    printCsv(sliced as unknown as Record<string, unknown>[]);
                    return;
                }
                if (options.format === "ndjson") {
                    printNdjson(sliced);
                    return;
                }
                printTable(
                    sliced.map((p) => ({
                        id: p.parkID,
                        ad: p.parkName,
                        ilce: p.district,
                        bos: p.emptyCapacity,
                        kapasite: p.capacity,
                        acik: p.isOpen ? "Evet" : "Hayır",
                    })),
                    "Eşleşen İSPARK otoparkı bulunamadı.",
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("trafik")
        .description("Anlık İstanbul trafik yoğunluk indeksini gösterir.")
        .addOption(outputFormatOption())
        .action(async (options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const data = await trafik(clientFactory()).getTrafikIndeksi(getRequestOptions());
                if (options.format === "json") {
                    printJson(data, compact);
                    return;
                }
                if (options.format === "csv") {
                    printCsv([data as unknown as Record<string, unknown>]);
                    return;
                }
                if (options.format === "ndjson") {
                    printNdjson([data]);
                    return;
                }
                printTable(
                    [{ Istanbul: `%${data.TI}`, Anadolu: `%${data.TI_An}`, Avrupa: `%${data.TI_Av}` }],
                    "Trafik verisi alınamadı.",
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("health")
        .description("İBB servislerinin erişilebilirliğini, gecikmesini ve şema kaymasını kontrol eder.")
        .addOption(outputFormatOption())
        .action(async (options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const requestOptions = getRequestOptions();
                const client = clientFactory();
                const api = new IstanbulAPI({
                    fetch: (url, init) => client.fetchRaw(url, init),
                    ...(requestOptions?.timeoutMs !== undefined ? { timeoutMs: requestOptions.timeoutMs } : {}),
                });
                const report = await checkApiHealth(api, undefined, {
                    timeoutMs: requestOptions?.timeoutMs ?? 10_000,
                    signal: requestOptions?.signal,
                });

                if (options.format === "json") {
                    printJson(report, compact);
                } else if (options.format === "csv") {
                    printCsv(
                        report.results.map((r) => ({
                            name: r.name,
                            status: r.status,
                            latencyMs: r.latencyMs,
                            recordCount: r.recordCount ?? "",
                            missingFields: r.missingFields.join("|"),
                            errorCode: r.errorCode ?? "",
                        })),
                    );
                } else if (options.format === "ndjson") {
                    printNdjson(report.results);
                } else {
                    console.log(`${pc.bold("Overall Status:")} ${report.overallStatus} (${report.checkedAt})\n`);
                    printTable(
                        report.results.map((r) => ({
                            probe: r.name,
                            status: r.status,
                            latencyMs: r.latencyMs,
                            records: r.recordCount ?? "-",
                            drift: r.missingFields.length > 0 ? r.missingFields.join(",") : "none",
                            error: r.errorCode ?? "",
                        })),
                        "Prob bulunamadı.",
                    );
                }

                if (report.overallStatus === "unhealthy") {
                    process.exitCode = CLI_EXIT_CODES.UPSTREAM_ERROR;
                }
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("completion")
        .description("Kabuk otomatik tamamlama betiği üretir (bash, zsh veya fish).")
        .argument("<shell>", "Hedef kabuk: bash, zsh veya fish")
        .action((shell: string) => {
            try {
                console.log(generateCompletionScript(shell.trim().toLowerCase()));
            } catch (error) {
                handleCommandError(error);
            }
        });

    return program;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    createProgram().parseAsync(process.argv);
}
