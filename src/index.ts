import { IstanbulClient, IstanbulClientOptions } from "./client.js";
import { CacheProvider } from "./common/cache/memoryCache.js";
import { ckan } from "./endpoints/ckan.js";
import { havaKalitesi } from "./endpoints/havaKalitesi.js";
import { iett } from "./endpoints/iett.js";
import { ispark } from "./endpoints/ispark.js";
import { metro } from "./endpoints/metro.js";
import { trafik } from "./endpoints/trafik.js";

export class IstanbulAPI {
    private readonly client: IstanbulClient;

    public readonly ckan;
    public readonly ispark;
    public readonly metro;
    public readonly iett;
    public readonly havaKalitesi;
    public readonly trafik;

    constructor(baseUrlOrOptions?: string | IstanbulClientOptions) {
        this.client = new IstanbulClient(baseUrlOrOptions);

        this.ckan = ckan(this.client);
        this.ispark = ispark(this.client);
        this.metro = metro(this.client);
        this.iett = iett(this.client);
        this.havaKalitesi = havaKalitesi(this.client);
        this.trafik = trafik(this.client);
    }

    get cache(): CacheProvider | undefined {
        return this.client.cache;
    }

    clearCache(): void {
        this.client.clearCache();
    }
}

export {
    IstanbulClient,
    IstanbulClientOptions,
    IstanbulLogger,
    RequestOptions,
    QueryParams,
    FetchLike,
    BrowserTransportMode,
    CacheMode,
    IstanbulRequestContext,
    IstanbulResponseContext,
    IstanbulErrorContext,
    IstanbulInterceptors,
    CsvRequestOptions,
} from "./client.js";
export { MemoryCache, MemoryCacheOptions, CacheProvider } from "./common/cache/memoryCache.js";
export {
    IstanbulError,
    ApiError,
    TimeoutError,
    NetworkError,
    AbortError,
    ValidationError,
    isAbortError,
} from "./common/errors/index.js";
export {
    RetryConfig,
    DEFAULT_RETRY_CONFIG,
    executeWithRetry,
    parseRetryAfter,
    calculateBackoff,
    isRetryableError,
} from "./common/retry/retryMiddleware.js";
export {
    checkApiHealth,
    checkEndpointHealth,
    detectSchemaDrift,
    DEFAULT_HEALTH_PROBES,
    HealthProbe,
    HealthReport,
    EndpointHealthResult,
    HealthStatus,
    HealthCheckOptions,
    SchemaDriftResult,
} from "./common/monitoring/healthCheck.js";
export {
    createMockClient,
    MockRoute,
    MockRouteMatcher,
    MockRouteResponse,
    MockClientResult,
} from "./common/testing/mockClient.js";
export {
    paginatePackages,
    paginateDatastore,
    collectPages,
    PaginatePackagesOptions,
    PaginateDatastoreOptions,
} from "./common/utils/pagination.js";
export { streamCSVRows, streamDatastoreNDJSON, StreamCsvOptions } from "./common/utils/streaming.js";
export {
    createObjectValidator,
    createArrayValidator,
    assertObject,
    assertArray,
    isPlainObject,
    ResponseValidator,
    FieldType,
    FieldRule,
    ObjectSchema,
} from "./common/utils/validation.js";
export { parseCsvLine, parseCsvRow, parseCsvRecords, coerceCsvCell, CsvParseOptions } from "./common/utils/csv.js";
export {
    toGeoJSON,
    toGeoJSONFeature,
    extractCoordinates,
    normalizeCoordinate,
    GeoJSONFeatureCollection,
    GeoJSONFeature,
    GeoJSONPoint,
    GeoJSONPosition,
} from "./common/utils/geojson.js";
export { buildSoapEnvelope, extractSoapJsonResult } from "./common/transport/soap.js";
export { CKANQueryBuilder } from "./endpoints/ckanQueryBuilder.js";
export * from "./endpoints/ckan.js";
export * from "./endpoints/ispark.js";
export * from "./endpoints/metro.js";
export * from "./endpoints/iett.js";
export * from "./endpoints/havaKalitesi.js";
export * from "./endpoints/trafik.js";
export { PACKAGE_VERSION } from "./version.js";
