import {
  calculateDistanceKm,
  findAreaCoordinates,
  SERVICE_AREAS,
} from "@/data/locations";

export interface ResolvedLocation {
  label: string;
  latitude: number;
  longitude: number;
  source: "preset" | "gps" | "search";
  approximate?: boolean;
}

function getPositionPromise(
  options: PositionOptions
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function findNearestKnownArea(
  latitude: number,
  longitude: number,
  maxKm = 25
): { label: string; city: string; distanceKm: number } | null {
  let closest: { label: string; city: string; distanceKm: number } | null = null;
  let closestDist = Infinity;
  for (const area of SERVICE_AREAS) {
    const d = calculateDistanceKm(
      latitude,
      longitude,
      area.latitude,
      area.longitude
    );
    if (d < closestDist) {
      closestDist = d;
      closest = {
        label:
          area.name === area.city ? area.name : `${area.name}, ${area.city}`,
        city: area.city,
        distanceKm: d,
      };
    }
  }
  return closest && closestDist <= maxKm ? closest : null;
}

/**
 * Uses browser Geolocation API to get the person's current coordinates
 * (with automatic standard-accuracy fallback for laptops/desktops),
 * then resolves a clean city/area name via local service areas & Nominatim.
 */
export async function detectCurrentPersonLocation(): Promise<{
  ok: boolean;
  location?: ResolvedLocation;
  error?: string;
}> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    return {
      ok: false,
      error: "Geolocation is not supported by your browser.",
    };
  }

  if (!window.isSecureContext) {
    return {
      ok: false,
      error:
        "GPS requires HTTPS (such as Netlify) or http://localhost. Please open via localhost or HTTPS, or enter your area manually.",
    };
  }

  let pos: GeolocationPosition;
  try {
    pos = await getPositionPromise({
      enableHighAccuracy: true,
      timeout: 6000,
      maximumAge: 0,
    });
  } catch (err) {
    const geoErr = err as GeolocationPositionError;
    if (geoErr?.code === 1 /* PERMISSION_DENIED */) {
      return {
        ok: false,
        error:
          "Location permission was denied. Please allow location access in your browser or enter your area manually.",
      };
    }

    // Fallback to standard/Wi-Fi accuracy (prevents timeouts on desktops/indoors)
    try {
      pos = await getPositionPromise({
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 0,
      });
    } catch (fallbackErr) {
      const fb = fallbackErr as GeolocationPositionError;
      if (fb?.code === 1) {
        return {
          ok: false,
          error:
            "Location permission was denied. Please allow location access in your browser or enter your area manually.",
        };
      }
      if (fb?.code === 3) {
        return {
          ok: false,
          error:
            "Location request timed out. Please check OS location services or enter your area manually.",
        };
      }
      return {
        ok: false,
        error:
          "Your device could not determine a location right now. Please enter your area manually.",
      };
    }
  }

  const latitude = pos.coords.latitude;
  const longitude = pos.coords.longitude;
  const isCoarseFix = (pos.coords.accuracy ?? 0) > 2000; // >2 km indicates desktop Wi-Fi/IP estimate

  const nearestKnown = findNearestKnownArea(latitude, longitude, 25);
  let label = nearestKnown ? nearestKnown.label : "Current Location";

  // If accuracy is coarse (desktop IP/Wi-Fi) and near a known city like Kakinada/Hyderabad,
  // use the clean city name instead of a nearby rural hamlet/village name.
  if (isCoarseFix && nearestKnown) {
    return {
      ok: true,
      location: {
        label: nearestKnown.distanceKm <= 6 ? nearestKnown.label : nearestKnown.city,
        latitude,
        longitude,
        source: "gps",
        approximate: true,
      },
    };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      }
    );
    window.clearTimeout(timer);
    if (resp.ok) {
      const data = (await resp.json()) as {
        display_name?: string;
        address?: {
          suburb?: string;
          neighbourhood?: string;
          city_district?: string;
          village?: string;
          town?: string;
          city?: string;
          county?: string;
          state_district?: string;
          state?: string;
        };
      };
      const addr = data.address;
      const urbanArea =
        addr?.suburb || addr?.neighbourhood || addr?.city_district;
      const rawCity =
        addr?.city ||
        addr?.town ||
        addr?.state_district?.replace(/\s+District$/i, "") ||
        addr?.state;

      // If coordinates are within a known city hub (e.g. Kakinada) and Nominatim
      // only resolved a rural village like Kotturu without an urban suburb, prefer the city/area name.
      if (nearestKnown && !urbanArea) {
        label =
          nearestKnown.distanceKm <= 6 ? nearestKnown.label : nearestKnown.city;
      } else if (urbanArea && rawCity && urbanArea !== rawCity) {
        label = `${urbanArea}, ${rawCity}`;
      } else if (rawCity) {
        label = rawCity;
      } else if (addr?.village && nearestKnown) {
        label = nearestKnown.city;
      } else if (addr?.village) {
        label = addr.village;
      }
    }
  } catch {
    // Keep nearestKnown or "Current Location"
  }

  return {
    ok: true,
    location: {
      label,
      latitude,
      longitude,
      source: "gps",
      approximate: isCoarseFix,
    },
  };
}

/**
 * Resolves a typed location string: checks preset areas first, then queries
 * OpenStreetMap Nominatim for any city/neighborhood in India/worldwide.
 */
export async function resolveTypedLocation(
  query: string
): Promise<ResolvedLocation> {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      label: "Kakinada",
      latitude: 16.9891,
      longitude: 82.2475,
      source: "preset",
    };
  }

  const normalized = trimmed.toLowerCase();
  const preset = SERVICE_AREAS.find(
    (a) =>
      a.name.toLowerCase() === normalized ||
      normalized.includes(a.name.toLowerCase())
  );
  if (preset) {
    return {
      label: preset.name,
      latitude: preset.latitude,
      longitude: preset.longitude,
      source: "preset",
    };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        trimmed
      )}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      }
    );
    window.clearTimeout(timer);
    if (resp.ok) {
      const results = (await resp.json()) as Array<{
        lat: string;
        lon: string;
        display_name?: string;
      }>;
      if (results.length > 0) {
        const lat = Number(results[0].lat);
        const lon = Number(results[0].lon);
        if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
          return {
            label: trimmed,
            latitude: lat,
            longitude: lon,
            source: "search",
          };
        }
      }
    }
  } catch {
    // Fallback below
  }

  const fallback = findAreaCoordinates(trimmed);
  return {
    label: trimmed,
    latitude: fallback.latitude,
    longitude: fallback.longitude,
    source: "preset",
  };
}
