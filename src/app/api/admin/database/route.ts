import { NextRequest, NextResponse } from "next/server";
import {
  DEMO_CUSTOMER_PROFILES,
  DEMO_ENQUIRIES,
  DEMO_JOB_REQUESTS,
  DEMO_REVIEWS,
  DEMO_USERS,
  DEMO_WORKERS,
} from "@/data/demo-workers";
import { authorizeAdminRequest } from "@/lib/admin-auth";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";

const VALID_TABLES = [
  "users",
  "worker_profiles",
  "customer_profiles",
  "worker_availability",
  "job_requests",
  "reviews_and_ratings",
  "saved_workers",
  "platform_enquiries",
] as const;

type TableName = (typeof VALID_TABLES)[number];

function isValidTable(name: string): name is TableName {
  return (VALID_TABLES as readonly string[]).includes(name);
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str =
    typeof value === "object" ? JSON.stringify(value) : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((h) => escapeCsvCell(row[h])).join(",")
    ),
  ];
  return lines.join("\n");
}

function buildPrototypeTables(): Record<TableName, Record<string, unknown>[]> {
  const users: Record<string, unknown>[] = DEMO_USERS.map((u) => ({
    id: u.id,
    role: u.role,
    full_name: u.fullName,
    email: u.email,
    mobile_number: u.mobileNumber,
    created_at: u.createdAt,
  }));

  const worker_profiles: Record<string, unknown>[] = DEMO_WORKERS.map((w) => ({
    id: w.id,
    full_name: w.fullName,
    profession: w.profession,
    skills: w.skills,
    experience_years: w.experienceYears,
    service_area: w.serviceArea,
    city: w.city,
    latitude: w.latitude,
    longitude: w.longitude,
    exact_address_private: w.exactAddressPrivate ?? null,
    wage_amount: w.wageAmount,
    wage_unit: w.wageUnit,
    languages: w.languages,
    working_hours_start: w.workingHoursStart,
    working_hours_end: w.workingHoursEnd,
    is_available: w.isAvailable,
    is_demo: w.isDemo,
    rating_avg: w.ratingAvg,
    review_count: w.reviewCount,
    completed_jobs_count: w.completedJobsCount,
    created_at: w.createdAt,
  }));

  const customer_profiles: Record<string, unknown>[] = Object.values(
    DEMO_CUSTOMER_PROFILES
  ).map((c) => ({
    id: c.id,
    full_name: c.fullName,
    preferred_area: c.preferredArea,
    city: c.city,
    latitude: c.latitude,
    longitude: c.longitude,
    address_notes: c.addressNotes ?? null,
    created_at: c.createdAt,
  }));

  const worker_availability: Record<string, unknown>[] = DEMO_WORKERS.flatMap(
    (w) =>
      w.availabilitySchedule.map((slot, idx) => ({
        id: `${w.id}-slot-${idx + 1}`,
        worker_id: w.id,
        worker_name: w.fullName,
        city: w.city,
        available_date: slot.date,
        is_available: slot.isAvailable,
        start_time: slot.startTime,
        end_time: slot.endTime,
      }))
  );

  const job_requests: Record<string, unknown>[] = DEMO_JOB_REQUESTS.map((j) => ({
    id: j.id,
    customer_id: j.customerId,
    worker_id: j.workerId,
    customer_name: j.customerName,
    worker_name: j.workerName,
    profession: j.profession,
    title: j.title,
    description: j.description,
    job_location: j.jobLocation,
    preferred_date: j.preferredDate,
    preferred_time: j.preferredTime,
    estimated_budget: j.estimatedBudget ?? null,
    status: j.status,
    worker_response_note: j.workerResponseNote ?? null,
    created_at: j.createdAt,
    updated_at: j.updatedAt,
  }));

  const reviews_and_ratings: Record<string, unknown>[] = DEMO_REVIEWS.map(
    (r) => ({
      id: r.id,
      job_request_id: r.jobRequestId ?? null,
      worker_id: r.workerId,
      customer_id: r.customerId,
      customer_name: r.customerName,
      rating: r.rating,
      comment: r.comment,
      created_at: r.createdAt,
    })
  );

  const saved_workers: Record<string, unknown>[] = Object.values(
    DEMO_CUSTOMER_PROFILES
  ).flatMap((c) =>
    c.savedWorkerIds.map((wid, idx) => ({
      id: `saved-${c.id}-${idx + 1}`,
      customer_id: c.id,
      customer_name: c.fullName,
      worker_id: wid,
      created_at: c.createdAt,
    }))
  );

  const platform_enquiries: Record<string, unknown>[] = DEMO_ENQUIRIES.map(
    (e) => ({
      id: e.id,
      worker_id: e.workerId,
      worker_name: e.workerName,
      customer_id: e.customerId,
      customer_name: e.customerName,
      message: e.message,
      reply: e.reply ?? null,
      created_at: e.createdAt,
    })
  );

  return {
    users,
    worker_profiles,
    customer_profiles,
    worker_availability,
    job_requests,
    reviews_and_ratings,
    saved_workers,
    platform_enquiries,
  };
}

function filterRows(
  rows: Record<string, unknown>[],
  city: string,
  search: string
): Record<string, unknown>[] {
  let filtered = rows;
  if (city) {
    const c = city.toLowerCase();
    filtered = filtered.filter((row) =>
      JSON.stringify(row).toLowerCase().includes(c)
    );
  }
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter((row) =>
      JSON.stringify(row).toLowerCase().includes(q)
    );
  }
  return filtered;
}

export async function GET(request: NextRequest) {
  // Reject URL query-string keys explicitly to prevent secret leakage in access logs
  if (request.nextUrl.searchParams.has("key")) {
    return NextResponse.json(
      {
        error:
          "Do not pass admin credentials in URL query parameters. Use the /admin login form, x-admin-key header, or Authorization: Bearer header.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const params = request.nextUrl.searchParams;
  const tableParam = (params.get("table") || "all").trim();
  const city = (params.get("city") || "").trim();
  const search = (params.get("search") || "").trim();
  const format = (params.get("format") || "json").toLowerCase();
  const limit = Math.min(Math.max(Number(params.get("limit")) || 100, 1), 500);
  const offset = Math.max(Number(params.get("offset")) || 0, 0);

  if (tableParam !== "all" && !isValidTable(tableParam)) {
    return NextResponse.json(
      {
        error: `Invalid table "${tableParam}". Valid tables: all, ${VALID_TABLES.join(", ")}`,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const targetTables: TableName[] =
    tableParam === "all" ? [...VALID_TABLES] : [tableParam];

  // 1. Live Supabase PostgreSQL mode
  if (isSupabaseAdminConfigured()) {
    const supabaseAdmin = createSupabaseAdminClient()!;
    const tableResults: Record<
      string,
      {
        totalCount: number;
        returnedCount: number;
        rows: Record<string, unknown>[];
        error?: string;
      }
    > = {};

    await Promise.all(
      targetTables.map(async (tbl) => {
        let query = supabaseAdmin
          .from(tbl)
          .select("*", { count: "exact" })
          .range(offset, offset + limit - 1);

        if (city && (tbl === "worker_profiles" || tbl === "customer_profiles")) {
          query = query.ilike("city", `%${city}%`);
        }

        const { data, count, error } = await query;
        if (error) {
          tableResults[tbl] = {
            totalCount: 0,
            returnedCount: 0,
            rows: [],
            error: error.message,
          };
          return;
        }

        const rawRows = (data ?? []) as Record<string, unknown>[];
        const postFiltered = filterRows(rawRows, city, search);
        tableResults[tbl] = {
          totalCount: count ?? postFiltered.length,
          returnedCount: postFiltered.length,
          rows: postFiltered,
        };
      })
    );

    if (format === "csv" && tableParam !== "all") {
      const csv = toCsv(tableResults[tableParam]?.rows ?? []);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="kaamnear-${tableParam}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      {
        source: "supabase-postgresql",
        authMethod: auth.method,
        authenticatedAs: auth.subject,
        queriedAt: new Date().toISOString(),
        filters: {
          table: tableParam,
          city: city || null,
          search: search || null,
          limit,
          offset,
        },
        counts: Object.fromEntries(
          Object.entries(tableResults).map(([k, v]) => [k, v.totalCount])
        ),
        tables: tableResults,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  // 2. Local Prototype Dataset mode (mirrors supabase/schema.sql tables)
  const allPrototype = buildPrototypeTables();
  const tableResults: Record<
    string,
    {
      totalCount: number;
      returnedCount: number;
      rows: Record<string, unknown>[];
    }
  > = {};

  for (const tbl of targetTables) {
    const filtered = filterRows(allPrototype[tbl], city, search);
    const sliced = filtered.slice(offset, offset + limit);
    tableResults[tbl] = {
      totalCount: filtered.length,
      returnedCount: sliced.length,
      rows: sliced,
    };
  }

  if (format === "csv" && tableParam !== "all") {
    const csv = toCsv(tableResults[tableParam]?.rows ?? []);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kaamnear-${tableParam}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const workersRows = allPrototype.worker_profiles;
  const jobsRows = allPrototype.job_requests;

  return NextResponse.json(
    {
      source: "local-prototype-seed",
      authMethod: auth.method,
      authenticatedAs: auth.subject,
      note:
        "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY) are not configured, so the endpoint is returning the seeded schema tables. Set them in Netlify Environment Variables to query live PostgreSQL.",
      queriedAt: new Date().toISOString(),
      filters: {
        table: tableParam,
        city: city || null,
        search: search || null,
        limit,
        offset,
      },
      summary: {
        totalUsers: allPrototype.users.length,
        totalWorkers: workersRows.length,
        availableWorkers: workersRows.filter((w) => w.is_available === true)
          .length,
        totalCustomers: allPrototype.customer_profiles.length,
        totalJobRequests: jobsRows.length,
        pendingJobRequests: jobsRows.filter((j) => j.status === "pending")
          .length,
        acceptedJobRequests: jobsRows.filter((j) => j.status === "accepted")
          .length,
        completedJobRequests: jobsRows.filter((j) => j.status === "completed")
          .length,
      },
      counts: Object.fromEntries(
        Object.entries(tableResults).map(([k, v]) => [k, v.totalCount])
      ),
      tables: tableResults,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
