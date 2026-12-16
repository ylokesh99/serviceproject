import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "KaamNear API",
      databaseMode: isSupabaseAdminConfigured()
        ? "supabase-postgresql"
        : isSupabaseConfigured()
        ? "supabase-client-only"
        : "local-prototype-seed",
      endpoints: {
        health: "/api/health",
        workers: "/api/workers",
        workerDetail: "/api/workers/[id]",
        adminSession: "/api/admin/session",
        adminDatabase: "/api/admin/database",
      },
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}
