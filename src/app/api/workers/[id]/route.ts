import { NextResponse } from "next/server";
import { DEMO_REVIEWS, DEMO_WORKERS } from "@/data/demo-workers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();

  if (supabase) {
    const { data: worker, error } = await supabase
      .from("public_worker_profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!worker) {
      return NextResponse.json({ error: "Worker not found." }, { status: 404 });
    }

    const { data: reviews } = await supabase
      .from("reviews_and_ratings")
      .select("id, worker_id, customer_name, rating, comment, created_at")
      .eq("worker_id", id)
      .order("created_at", { ascending: false });

    return NextResponse.json({
      source: "supabase-postgresql",
      worker,
      reviews: reviews ?? [],
    });
  }

  const worker = DEMO_WORKERS.find((w) => w.id === id);
  if (!worker) {
    return NextResponse.json({ error: "Worker not found." }, { status: 404 });
  }

  const publicProfile = {
    id: worker.id,
    fullName: worker.fullName,
    photoUrl: worker.photoUrl,
    profession: worker.profession,
    skills: worker.skills,
    experienceYears: worker.experienceYears,
    serviceArea: worker.serviceArea,
    city: worker.city,
    latitude: worker.latitude,
    longitude: worker.longitude,
    wageAmount: worker.wageAmount,
    wageUnit: worker.wageUnit,
    languages: worker.languages,
    bio: worker.bio,
    workingHoursStart: worker.workingHoursStart,
    workingHoursEnd: worker.workingHoursEnd,
    isAvailable: worker.isAvailable,
    availabilitySchedule: worker.availabilitySchedule,
    isDemo: worker.isDemo,
    ratingAvg: worker.ratingAvg,
    reviewCount: worker.reviewCount,
    completedJobsCount: worker.completedJobsCount,
    createdAt: worker.createdAt,
  };

  const reviews = DEMO_REVIEWS.filter((r) => r.workerId === id);

  return NextResponse.json({
    source: "local-prototype-seed",
    worker: publicProfile,
    reviews,
  });
}
