import { IstanbulClient } from "../client.js";
import { CKANDatastoreSearchOptions, CKANDatastoreSearchResult } from "./ckan.js";

export class CKANQueryBuilder<T = any> {
    private readonly client: IstanbulClient;
    private readonly resourceId: string;
    private searchFilter?: string;
    private fieldFilters: Record<string, any> = {};
    private recordLimit = 100;
    private recordOffset = 0;
    private sortOrder?: string;
    private selectedFields?: string[];

    constructor(client: IstanbulClient, resourceId: string) {
        this.client = client;
        this.resourceId = resourceId;
    }

    where(field: string, value: any): this {
        this.fieldFilters[field] = value;
        return this;
    }

    filter(field: string, value: any): this {
        return this.where(field, value);
    }

    whereAll(filters: Record<string, any>): this {
        this.fieldFilters = { ...this.fieldFilters, ...filters };
        return this;
    }

    search(query: string): this {
        this.searchFilter = query;
        return this;
    }

    limit(count: number): this {
        this.recordLimit = count;
        return this;
    }

    offset(startIndex: number): this {
        this.recordOffset = startIndex;
        return this;
    }

    page(pageNumber: number, pageSize = 50): this {
        const p = Number.isFinite(pageNumber) ? Math.max(1, Math.floor(pageNumber)) : 1;
        const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 50;
        this.recordLimit = size;
        this.recordOffset = (p - 1) * size;
        return this;
    }

    sort(field: string, direction: "asc" | "desc" = "asc"): this {
        this.sortOrder = `${field} ${direction}`;
        return this;
    }

    fields(fields: string[]): this {
        this.selectedFields = fields;
        return this;
    }

    toParams(): CKANDatastoreSearchOptions {
        const params: CKANDatastoreSearchOptions = {
            resource_id: this.resourceId,
            limit: this.recordLimit,
            offset: this.recordOffset,
        };

        if (this.searchFilter) {
            params.q = this.searchFilter;
        }

        if (Object.keys(this.fieldFilters).length > 0) {
            params.filters = { ...this.fieldFilters };
        }

        if (this.sortOrder) {
            params.sort = this.sortOrder;
        }

        if (this.selectedFields && this.selectedFields.length > 0) {
            params.fields = [...this.selectedFields];
        }

        return params;
    }

    async execute(): Promise<CKANDatastoreSearchResult<T>> {
        const params = this.toParams();
        const apiParams: Record<string, any> = { ...params };
        if (Array.isArray(apiParams.fields)) {
            apiParams.fields = apiParams.fields.join(",");
        }
        return this.client.getCKAN<CKANDatastoreSearchResult<T>>("datastore_search", apiParams);
    }

    async fetchAll(options: { batchSize?: number; maxRecords?: number } = {}): Promise<T[]> {
        const rawBatchSize = options.batchSize ?? 1000;
        const batchSize = Number.isFinite(rawBatchSize) ? Math.max(1, Math.floor(rawBatchSize)) : 1000;
        const maxRecords = options.maxRecords ?? Infinity;
        if (maxRecords <= 0) {
            return [];
        }
        const allRecords: T[] = [];
        let currentOffset = this.recordOffset;

        while (allRecords.length < maxRecords) {
            const remaining = maxRecords - allRecords.length;
            const currentLimit = Math.min(batchSize, remaining);
            const clone = new CKANQueryBuilder<T>(this.client, this.resourceId);
            clone.fieldFilters = { ...this.fieldFilters };
            clone.searchFilter = this.searchFilter;
            clone.sortOrder = this.sortOrder;
            clone.selectedFields = this.selectedFields;
            clone.recordLimit = currentLimit;
            clone.recordOffset = currentOffset;

            const res = await clone.execute();
            if (!res.records || res.records.length === 0) {
                break;
            }

            const slice = res.records.length > remaining ? res.records.slice(0, remaining) : res.records;
            allRecords.push(...slice);
            currentOffset += slice.length;

            if (res.records.length < currentLimit || currentOffset >= res.total) {
                break;
            }
        }

        return allRecords;
    }
}
