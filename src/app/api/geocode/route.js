import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const geocodeCache = new Map();
const MAX_CACHE_ENTRIES = 500;

function verifyAuthenticatedUser(request) {
    const token = request.cookies.get("token")?.value;

    if (!token || !process.env.JWT_SECRET) {
        return null;
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "admin" && decoded.role !== "employee") {
            return null;
        }

        return decoded;
    } catch {
        return null;
    }
}

function parseCoordinate(rawValue, min, max) {
    if (rawValue === null || rawValue === undefined || rawValue === "") {
        return null;
    }

    const num = Number(rawValue);

    if (!Number.isFinite(num) || num < min || num > max) {
        return null;
    }

    return num;
}

async function handleReverseGeocode(request, rawLat, rawLon) {
    const user = verifyAuthenticatedUser(request);

    if (!user) {
        return NextResponse.json(
            { message: "Unauthorized. Please login." },
            { status: 401 }
        );
    }

    const lat = parseCoordinate(rawLat, -90, 90);
    const lon = parseCoordinate(rawLon, -180, 180);

    if (lat === null || lon === null) {
        return NextResponse.json(
            { message: "Valid lat (-90..90) and lon (-180..180) are required." },
            { status: 400 }
        );
    }

    const cacheKey = `${lat.toFixed(5)},${lon.toFixed(5)}`;

    if (geocodeCache.has(cacheKey)) {
        return NextResponse.json(
            {
                cached: true,
                ...geocodeCache.get(cacheKey),
            },
            { status: 200 }
        );
    }

    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lon));
    url.searchParams.set("addressdetails", "1");

    const osmResponse = await fetch(url.toString(), {
        method: "GET",
        headers: {
            "User-Agent": "EmployeeManagementSystem/1.0",
            Accept: "application/json",
        },
        cache: "no-store",
    });

    if (!osmResponse.ok) {
        return NextResponse.json(
            { message: "Failed to fetch address from OpenStreetMap." },
            { status: 502 }
        );
    }

    const data = await osmResponse.json();

    if (data.error) {
        return NextResponse.json(
            { message: data.error },
            { status: 404 }
        );
    }

    const address = data.address || {};
    const payload = {
        place_id: data.place_id,
        lat: data.lat,
        lon: data.lon,
        display_name: data.display_name,
        address,
        boundingbox: data.boundingbox,
        summary: {
            area:
                address.quarter ||
                address.neighbourhood ||
                address.suburb ||
                "",
            city:
                address.city ||
                address.town ||
                address.state_district ||
                address.county ||
                "",
            state: address.state || "",
            postcode: address.postcode || "",
            country: address.country || "",
        },
    };

    if (geocodeCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = geocodeCache.keys().next().value;
        geocodeCache.delete(oldestKey);
    }
    geocodeCache.set(cacheKey, payload);

    return NextResponse.json(
        {
            cached: false,
            ...payload,
        },
        { status: 200 }
    );
}

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const rawLat = searchParams.get("lat") ?? searchParams.get("latitude");
        const rawLon = searchParams.get("lon") ?? searchParams.get("longitude");

        return await handleReverseGeocode(request, rawLat, rawLon);
    } catch (error) {
        console.error("Reverse Geocode GET Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}

export async function POST(request) {
    try {
        const body = await request.json();
        const rawLat = body?.lat ?? body?.latitude;
        const rawLon = body?.lon ?? body?.longitude;

        return await handleReverseGeocode(request, rawLat, rawLon);
    } catch (error) {
        console.error("Reverse Geocode POST Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
