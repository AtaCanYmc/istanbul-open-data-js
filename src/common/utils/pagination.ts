import { IstanbulClient, RequestOptions } from "../../client.js";
import { ckan, CKANDatastoreSearchOptions, CKANPackage, CKANPackageSearchOptions } from "../../endpoints/ckan.js";

export interface PaginatePackagesOptions extends Omit<CKANPackageSearchOptions, "rows" | "start"> {
    pageSize?: number;
    startOffset?: number;
    maxPages?: number;
    maxItems?: number;
    requestOptions?: RequestOptions<any>;
}

export interface PaginateDatastoreOptions extends Omit<CKANDatastoreSearchOptions, "resource_id" | "limit" | "offset"> {
    pageSize?: number;
    startOffset?: number;
    maxPages?: number;
    maxItems?: number;
    requestOptions?: RequestOptions<any>;
}

/**
 * CKAN veri seti kataloğu üzerinde sayfa sayfa dönen async generator yardımcısı.
 */
export async function* paginatePackages(
    client: IstanbulClient,
    query?: string,
    options: PaginatePackagesOptions = {},
): AsyncGenerator<CKANPackage[], void, unknown> {
    const { pageSize = 50, startOffset = 0, maxPages, maxItems, requestOptions, ...searchOptions } = options;

    const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 50;
    const endpoint = ckan(client);
    let offset = Number.isFinite(startOffset) ? Math.max(0, Math.floor(startOffset)) : 0;
    let pagesFetched = 0;
    let totalYielded = 0;

    while (true) {
        if (maxPages !== undefined && pagesFetched >= maxPages) {
            break;
        }
        if (maxItems !== undefined && totalYielded >= maxItems) {
            break;
        }

        const remaining = maxItems !== undefined ? maxItems - totalYielded : safePageSize;
        const rows = Math.min(safePageSize, remaining);

        const result = await endpoint.searchPackages(
            query,
            {
                ...searchOptions,
                rows,
                start: offset,
            },
            requestOptions,
        );

        const rawBatch = result.results ?? [];
        if (rawBatch.length === 0) {
            break;
        }

        const batch = maxItems !== undefined && rawBatch.length > remaining ? rawBatch.slice(0, remaining) : rawBatch;
        yield batch;
        pagesFetched += 1;
        totalYielded += batch.length;
        offset += batch.length;

        if (rawBatch.length < rows || offset >= result.count) {
            break;
        }
    }
}

/**
 * CKAN Datastore kaynağı üzerinde sayfa sayfa dönen async generator yardımcısı.
 */
export async function* paginateDatastore<T = Record<string, any>>(
    client: IstanbulClient,
    resourceId: string,
    options: PaginateDatastoreOptions = {},
): AsyncGenerator<T[], void, unknown> {
    const { pageSize = 100, startOffset = 0, maxPages, maxItems, requestOptions, ...searchOptions } = options;

    const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 100;
    const endpoint = ckan(client);
    let offset = Number.isFinite(startOffset) ? Math.max(0, Math.floor(startOffset)) : 0;
    let pagesFetched = 0;
    let totalYielded = 0;

    while (true) {
        if (maxPages !== undefined && pagesFetched >= maxPages) {
            break;
        }
        if (maxItems !== undefined && totalYielded >= maxItems) {
            break;
        }

        const remaining = maxItems !== undefined ? maxItems - totalYielded : safePageSize;
        const limit = Math.min(safePageSize, remaining);

        const result = await endpoint.searchDatastore<T>(
            resourceId,
            {
                ...searchOptions,
                limit,
                offset,
            },
            requestOptions,
        );

        const rawBatch = result.records ?? [];
        if (rawBatch.length === 0) {
            break;
        }

        const batch = maxItems !== undefined && rawBatch.length > remaining ? rawBatch.slice(0, remaining) : rawBatch;
        yield batch;
        pagesFetched += 1;
        totalYielded += batch.length;
        offset += batch.length;

        if (rawBatch.length < limit || (typeof result.total === "number" && offset >= result.total)) {
            break;
        }
    }
}

/**
 * Sayfa üreten bir AsyncIterable'ı düz diziye toplar.
 */
export async function collectPages<T>(iterable: AsyncIterable<T[]>, maxItems?: number): Promise<T[]> {
    const items: T[] = [];
    if (maxItems !== undefined && maxItems <= 0) {
        return items;
    }
    for await (const page of iterable) {
        for (const item of page) {
            items.push(item);
            if (maxItems !== undefined && items.length >= maxItems) {
                return items;
            }
        }
    }
    return items;
}
