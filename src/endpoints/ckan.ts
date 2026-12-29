import { IstanbulClient, RequestOptions } from "../client.js";
import { CKANQueryBuilder } from "./ckanQueryBuilder.js";

export interface CKANTag {
    id: string;
    name: string;
    display_name?: string;
    vocabulary_id?: string | null;
}

export interface CKANOrganization {
    id: string;
    name: string;
    title: string;
    type?: string;
    description?: string;
    image_url?: string;
}

export interface CKANResource {
    id: string;
    package_id: string;
    name: string;
    description?: string;
    format: string;
    url: string;
    datastore_active?: boolean;
    size?: number | null;
    created?: string;
    last_modified?: string;
}

export interface CKANPackage {
    id: string;
    name: string;
    title: string;
    notes?: string;
    author?: string;
    maintainer?: string;
    num_resources: number;
    num_tags: number;
    resources: CKANResource[];
    tags: CKANTag[];
    organization?: CKANOrganization;
    metadata_created: string;
    metadata_modified: string;
    url?: string;
    license_id?: string;
    license_title?: string;
    license_url?: string;
}

export interface CKANPackageSearchResult {
    count: number;
    results: CKANPackage[];
    sort?: string;
}

export interface CKANPackageSearchOptions {
    q?: string;
    fq?: string;
    rows?: number;
    start?: number;
    sort?: string;
}

export interface CKANDatastoreField {
    id: string;
    type: string;
    info?: {
        notes?: string;
        type_override?: string;
        label?: string;
    };
}

export interface CKANDatastoreSearchOptions {
    resource_id?: string;
    q?: string;
    filters?: Record<string, any>;
    limit?: number;
    offset?: number;
    sort?: string;
    fields?: string | string[];
}

export interface CKANDatastoreSearchResult<T = any> {
    include_total: boolean;
    resource_id: string;
    fields: CKANDatastoreField[];
    records_format: string;
    records: T[];
    limit: number;
    total: number;
    offset?: number;
    _links?: {
        start: string;
        next?: string;
        prev?: string;
    };
}

export function ckan(client: IstanbulClient) {
    return {
        /**
         * İBB Açık Veri Portalı üzerindeki tüm veri setlerini arar ve filtreler.
         */
        searchPackages(
            query?: string | CKANPackageSearchOptions,
            options?: CKANPackageSearchOptions,
            requestOptions?: RequestOptions<CKANPackageSearchResult>,
        ): Promise<CKANPackageSearchResult> {
            let params: Record<string, any> = {};
            if (typeof query === "string") {
                params.q = query;
                if (options) {
                    params = { ...params, ...options };
                }
            } else if (typeof query === "object" && query !== null) {
                params = { ...query };
            } else if (options) {
                params = { ...options };
            }
            return client.getCKAN<CKANPackageSearchResult>("package_search", params, requestOptions);
        },

        /**
         * Belirli bir veri setinin (package) meta bilgilerini ve kaynaklarını getirir.
         */
        getPackage(idOrName: string, requestOptions?: RequestOptions<CKANPackage>): Promise<CKANPackage> {
            return client.getCKAN<CKANPackage>("package_show", { id: idOrName }, requestOptions);
        },

        /**
         * Portaldaki tüm veri setlerinin slug isimlerini listeler.
         */
        listPackages(
            options?: { limit?: number; offset?: number },
            requestOptions?: RequestOptions<string[]>,
        ): Promise<string[]> {
            return client.getCKAN<string[]>("package_list", options || {}, requestOptions);
        },

        /**
         * Belirli bir Datastore kaynağı için akıcı (fluent) sorgu oluşturucu başlatır.
         */
        query<T = any>(resourceId: string): CKANQueryBuilder<T> {
            return new CKANQueryBuilder<T>(client, resourceId);
        },

        /**
         * Aktif Datastore kaynağında filtreleme, arama ve sayfalama yapar.
         */
        searchDatastore<T = any>(
            resourceId: string,
            options?: Omit<CKANDatastoreSearchOptions, "resource_id">,
            requestOptions?: RequestOptions<CKANDatastoreSearchResult<T>>,
        ): Promise<CKANDatastoreSearchResult<T>> {
            const params: Record<string, any> = {
                resource_id: resourceId,
                ...options,
            };
            if (Array.isArray(params.fields)) {
                params.fields = params.fields.join(",");
            }
            return client.getCKAN<CKANDatastoreSearchResult<T>>("datastore_search", params, requestOptions);
        },

        /**
         * Bir Datastore kaynağının tüm verilerini tek seferde JSON olarak çeker.
         */
        dumpDatastore<T = any>(resourceId: string, requestOptions?: RequestOptions<T>): Promise<T> {
            return client.getCKANDump<T>(resourceId, requestOptions);
        },

        /**
         * Portaldaki yayıncı kurum ve iştirakleri listeler.
         */
        listOrganizations(requestOptions?: RequestOptions<string[]>): Promise<string[]> {
            return client.getCKAN<string[]>("organization_list", {}, requestOptions);
        },

        /**
         * Portaldaki veri gruplarını listeler.
         */
        listGroups(requestOptions?: RequestOptions<string[]>): Promise<string[]> {
            return client.getCKAN<string[]>("group_list", {}, requestOptions);
        },

        /**
         * Portaldaki etiketleri (tags) listeler.
         */
        listTags(options?: { query?: string }, requestOptions?: RequestOptions<string[]>): Promise<string[]> {
            return client.getCKAN<string[]>("tag_list", options?.query ? { query: options.query } : {}, requestOptions);
        },

        /**
         * Belirli bir kaynağın (resource) meta verilerini döndürür.
         */
        getResource(id: string, requestOptions?: RequestOptions<CKANResource>): Promise<CKANResource> {
            return client.getCKAN<CKANResource>("resource_show", { id }, requestOptions);
        },

        /**
         * Belirli bir yayıncı kurumun (organization) detaylarını döndürür.
         */
        getOrganization(
            idOrName: string,
            requestOptions?: RequestOptions<CKANOrganization & Record<string, unknown>>,
        ): Promise<CKANOrganization & Record<string, unknown>> {
            return client.getCKAN<CKANOrganization & Record<string, unknown>>(
                "organization_show",
                { id: idOrName },
                requestOptions,
            );
        },

        /**
         * Belirli bir veri grubunun (group) detaylarını döndürür.
         */
        getGroup(
            idOrName: string,
            requestOptions?: RequestOptions<Record<string, unknown>>,
        ): Promise<Record<string, unknown>> {
            return client.getCKAN<Record<string, unknown>>("group_show", { id: idOrName }, requestOptions);
        },

        /**
         * Belirli bir etiketin (tag) detaylarını döndürür.
         */
        getTag(
            idOrName: string,
            requestOptions?: RequestOptions<CKANTag & Record<string, unknown>>,
        ): Promise<CKANTag & Record<string, unknown>> {
            return client.getCKAN<CKANTag & Record<string, unknown>>("tag_show", { id: idOrName }, requestOptions);
        },

        /**
         * CKAN portalının sürüm ve sistem durum bilgilerini döndürür.
         */
        getPortalStatus(requestOptions?: RequestOptions<Record<string, unknown>>): Promise<Record<string, unknown>> {
            return client.getCKAN<Record<string, unknown>>("status_show", {}, requestOptions);
        },
    };
}
