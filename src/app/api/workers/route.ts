import { NextRequest, NextResponse } from "next/server";
import { DEMO_WORKERS } from "@/data/demo-workers";
import { calculateDistanceKm } from "@/data/locations";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const city = (params.get("city") || "").trim().toLowerCase();
  const category = (params.get("category") || "").trim();
  const search = (params.get("search") || "").trim().toLowerCase();
  const includeUnavailable = params.get("includeUnavailable") === "true";
  const latParam = params.get("lat");
  const lngParam = params.get("lng");
  const radiusParam = params.get("radiusKm");

  const hasCoords =
    latParam !== null &&
    lngParam !== null &&
    !Number.isNaN(Number(latParam)) &&
    !Number.isNaN(Number(lngParam));
  const userLat = hasCoords ? Number(latParam) : null;
  const userLng = hasCoords ? Number(lngParam) : null;
  const radiusKm =
    radiusParam !== null && !Number.isNaN(Number(radiusParam))
      ? Number(radiusParam)
      : null;

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    // Query privacy-safe public_worker_profiles view (never exposes phone, email, or exact address)
    let query = supabase.from("public_worker_profiles").select("*");
    if (!includeUnavailable) {
      query = query.eq("is_available", true);
    }
    if (category && category !== "All") {
      query = query.eq("profession", category);
    }
    if (city) {
      query = query.ilike("city", `%${city}%`);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const enriched = (data ?? [])
      .map((w) => {
        const distanceKm =
          userLat !== null && userLng !== null
            ? calculateDistanceKm(
                userLat,
                userLng,
                Number(w.latitude),
                Number(w.longitude)
              )
            : null;
        return { ...w, distance_km: distanceKm };
      })
      .filter((w) => {
        if (radiusKm && w.distance_km !== null && w.distance_km > radiusKm) {
          return false;
        }
        if (search) {
          return JSON.stringify(w).toLowerCase().includes(search);
        }
        return true;
      });

    if (userLat !== null) {
      enriched.sort(
        (a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999)
      );
    }

    return NextResponse.json({
      source: "supabase-postgresql",
      count: enriched.length,
      workers: enriched,
    });
  }

  // Prototype mode: strip all private fields
  const publicWorkers = DEMO_WORKERS.map((w) => ({
    id: w.id,
    fullName: w.fullName,
    photoUrl: w.photoUrl,
    profession: w.profession,
    skills: w.skills,
    experienceYears: w.experienceYears,
    serviceArea: w.serviceArea,
    city: w.city,
    latitude: w.latitude,
    longitude: w.longitude,
    wageAmount: w.wageAmount,
    wageUnit: w.wageUnit,
    languages: w.languages,
    bio: w.bio,
    workingHoursStart: w.workingHoursStart,
    workingHoursEnd: w.workingHoursEnd,
    isAvailable: w.isAvailable,
    isDemo: w.isDemo,
    ratingAvg: w.ratingAvg,
    reviewCount: w.reviewCount,
    completedJobsCount: w.completedJobsCount,
    distanceKm:
      userLat !== null && userLng !== null
        ? calculateDistanceKm(userLat, userLng, w.latitude, w.longitude)
        : null,
  }))
    .filter((w) => {
      if (!includeUnavailable && !w.isAvailable) return false;
      if (category && category !== "All" && w.profession !== category) {
        return false;
      }
      if (city && !w.city.toLowerCase().includes(city)) return false;
      if (radiusKm && w.distanceKm !== null && w.distanceKm > radiusKm) {
        return false;
      }
      if (search) {
        const hay =
          `${w.fullName} ${w.profession} ${w.serviceArea} ${w.skills.join(" ")}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

  return NextResponse.json({
    source: "local-prototype-seed",
    count: publicWorkers.length,
    workers: publicWorkers,
  });
}
