export type GeoJSONPosition = [longitude: number, latitude: number];

export interface GeoJSONPoint {
    type: "Point";
    coordinates: GeoJSONPosition;
}

export interface GeoJSONFeature<P = Record<string, any>> {
    type: "Feature";
    geometry: GeoJSONPoint;
    properties: P;
    id?: string | number;
}

export interface GeoJSONFeatureCollection<P = Record<string, any>> {
    type: "FeatureCollection";
    features: GeoJSONFeature<P>[];
}

export function normalizeCoordinate(val: unknown): number | null {
    if (val === null || val === undefined) return null;
    if (typeof val === "number") {
        return Number.isFinite(val) ? val : null;
    }
    if (typeof val === "string") {
        const cleaned = val.trim().replace(",", ".");
        if (!cleaned || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
            return null;
        }
        const parsed = Number(cleaned);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function parseWktPoint(value: unknown): GeoJSONPosition | null {
    if (typeof value !== "string") return null;
    const match = value.trim().match(/^POINT\s*\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)$/i);
    if (!match) return null;
    const lon = Number(match[1]);
    const lat = Number(match[2]);
    if (Number.isFinite(lon) && Number.isFinite(lat) && lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90) {
        return [lon, lat];
    }
    return null;
}

/**
 * İBB veri formatlarındaki (İSPARK, İETT, Hava Kalitesi WKT POINT, CKAN ENLEM/BOYLAM vb.)
 * koordinatları standart WGS84 GeoJSON [longitude, latitude] dizisine dönüştürür.
 */
export function extractCoordinates(item: any): GeoJSONPosition | null {
    if (!item || typeof item !== "object") {
        return null;
    }

    let lat: number | null = null;
    let lon: number | null = null;

    if ("BOYLAM" in item && "ENLEM" in item) {
        lon = normalizeCoordinate(item.BOYLAM);
        lat = normalizeCoordinate(item.ENLEM);
    } else if ("boylam" in item && "enlem" in item) {
        lon = normalizeCoordinate(item.boylam);
        lat = normalizeCoordinate(item.enlem);
    } else if ("Boylam" in item && "Enlem" in item) {
        lon = normalizeCoordinate(item.Boylam);
        lat = normalizeCoordinate(item.Enlem);
    } else if ("latitude" in item && "longitude" in item) {
        lat = normalizeCoordinate(item.latitude);
        lon = normalizeCoordinate(item.longitude);
    } else if ("lat" in item && ("lng" in item || "lon" in item)) {
        lat = normalizeCoordinate(item.lat);
        lon = normalizeCoordinate(item.lng ?? item.lon);
    } else if ("LATITUDE" in item && "LONGITUDE" in item) {
        lat = normalizeCoordinate(item.LATITUDE);
        lon = normalizeCoordinate(item.LONGITUDE);
    } else if ("Location" in item) {
        return parseWktPoint(item.Location);
    } else if ("location" in item) {
        return parseWktPoint(item.location);
    } else if ("XKOORDINATI" in item && "YKOORDINATI" in item) {
        lon = normalizeCoordinate(item.XKOORDINATI);
        lat = normalizeCoordinate(item.YKOORDINATI);
    }

    if (lon !== null && lat !== null && lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90) {
        return [lon, lat];
    }

    return null;
}

export function toGeoJSONFeature<P = Record<string, any>>(item: any): GeoJSONFeature<P> | null {
    const coords = extractCoordinates(item);
    if (!coords) {
        return null;
    }

    const properties: any = { ...item };
    const id = item.Id ?? item.ID ?? item.id ?? item._id ?? item.parkID ?? item.SDURAKKODU;

    return {
        type: "Feature",
        geometry: {
            type: "Point",
            coordinates: coords,
        },
        properties: properties as P,
        ...(id !== undefined ? { id } : {}),
    };
}

export function toGeoJSON<P = Record<string, any>>(data: any): GeoJSONFeatureCollection<P> {
    let items: any[] = [];

    if (Array.isArray(data)) {
        items = data;
    } else if (data && typeof data === "object") {
        if (Array.isArray(data.records)) {
            items = data.records;
        } else if (Array.isArray(data.Data)) {
            items = data.Data;
        }
    }

    const features: GeoJSONFeature<P>[] = [];
    for (const item of items) {
        const feature = toGeoJSONFeature<P>(item);
        if (feature) {
            features.push(feature);
        }
    }

    return {
        type: "FeatureCollection",
        features,
    };
}
