export interface CsvParseOptions {
    parseNumbers?: boolean;
    stringColumns?: string[];
}

const STRICT_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

export function parseCsvLine(rawLine: string, delimiter = ";"): string[] {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    let wasQuoted = false;
    let i = 0;

    while (i < line.length) {
        const ch = line[i];

        if (inQuotes) {
            if (ch === '"') {
                if (line[i + 1] === '"') {
                    current += '"';
                    i += 2;
                    continue;
                }
                inQuotes = false;
                i += 1;
                continue;
            }
            current += ch;
            i += 1;
            continue;
        }

        if (ch === '"' && current.trim() === "" && !wasQuoted) {
            inQuotes = true;
            wasQuoted = true;
            current = "";
            i += 1;
            continue;
        }

        if (ch === delimiter) {
            cells.push(current.trim());
            current = "";
            wasQuoted = false;
            i += 1;
            continue;
        }

        current += ch;
        i += 1;
    }

    cells.push(current.trim());
    return cells;
}

export function coerceCsvCell(value: string, options?: { parseNumbers?: boolean }): string | number {
    if (options?.parseNumbers === false) {
        return value;
    }
    if (value === "" || !STRICT_NUMBER_RE.test(value)) {
        return value;
    }
    const numValue = Number(value);
    return Number.isFinite(numValue) ? numValue : value;
}

export function parseCsvRow<T>(rawLine: string, headers: string[], delimiter = ";", options?: CsvParseOptions): T {
    const values = parseCsvLine(rawLine, delimiter);
    const stringCols = options?.stringColumns ? new Set(options.stringColumns) : null;
    const obj: Record<string, string | number> = {};

    for (let j = 0; j < headers.length; j++) {
        const header = headers[j];
        if (!header || header === "__proto__" || header === "constructor" || header === "prototype") {
            continue;
        }

        const rawValue = values[j] ?? "";
        const keepAsString = options?.parseNumbers === false || (stringCols !== null && stringCols.has(header));
        obj[header] = coerceCsvCell(rawValue, { parseNumbers: !keepAsString });
    }

    return obj as T;
}

export function parseCsvRecords<T>(csv: string, delimiter = ";", options?: CsvParseOptions): T[] {
    const normalized = csv.startsWith("\uFEFF") ? csv.slice(1) : csv;
    const rawLines = normalized.split(/\r?\n/);

    let headerLineIndex = -1;
    for (let i = 0; i < rawLines.length; i++) {
        if (rawLines[i].trim() !== "") {
            headerLineIndex = i;
            break;
        }
    }

    if (headerLineIndex === -1) {
        return [];
    }

    const headers = parseCsvLine(rawLines[headerLineIndex], delimiter);
    const results: T[] = [];

    for (let i = headerLineIndex + 1; i < rawLines.length; i++) {
        const line = rawLines[i];
        if (!line || line.trim() === "") {
            continue;
        }
        results.push(parseCsvRow<T>(line, headers, delimiter, options));
    }

    return results;
}
