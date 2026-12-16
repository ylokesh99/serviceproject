import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  authorizeAdminRequest,
  createAdminSessionToken,
  getExpectedAdminKey,
  verifySecretTimingSafe,
} from "@/lib/admin-auth";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { authenticated: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      method: auth.method,
      subject: auth.subject,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  let body: { adminKey?: string; email?: string; password?: string } = {};
  try {
    body = (await request.json()) as {
      adminKey?: string;
      email?: string;
      password?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const expectedKey = getExpectedAdminKey();
  const providedKey = body.adminKey?.trim() || "";

  let subject: string | null = null;

  // Option A: Admin API Key authentication (in POST body, never URL query params)
  if (providedKey) {
    if (!expectedKey) {
      return NextResponse.json(
        {
          error:
            "ADMIN_API_KEY is not configured in environment variables on this server.",
        },
        { status: 503 }
      );
    }
    if (!verifySecretTimingSafe(providedKey, expectedKey)) {
      return NextResponse.json(
        { error: "Invalid administrator key." },
        { status: 401 }
      );
    }
    subject = "admin-portal-session";
  } else if (body.email && body.password && isSupabaseAdminConfigured()) {
    // Option B: Supabase Auth admin email + password login
    const supabaseServer = await createSupabaseServerClient();
    const supabaseAdmin = createSupabaseAdminClient();
    if (!supabaseServer || !supabaseAdmin) {
      return NextResponse.json(
        { error: "Supabase admin authentication is not configured." },
        { status: 503 }
      );
    }

    const { data, error } = await supabaseServer.auth.signInWithPassword({
      email: body.email.trim().toLowerCase(),
      password: body.password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Invalid email or password." },
        { status: 401 }
      );
    }

    const { data: userRow } = await supabaseAdmin
      .from("users")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    const isAdmin =
      data.user.app_metadata?.role === "admin" || userRow?.role === "admin";
    if (!isAdmin) {
      await supabaseServer.auth.signOut();
      return NextResponse.json(
        { error: "Forbidden: this account does not have administrator privileges." },
        { status: 403 }
      );
    }

    subject = data.user.email || data.user.id;
  } else {
    return NextResponse.json(
      { error: "Provide an adminKey (or Supabase admin email and password)." },
      { status: 400 }
    );
  }

  const sessionToken = createAdminSessionToken(subject);
  if (!sessionToken) {
    return NextResponse.json(
      { error: "Unable to create admin session token; check ADMIN_API_KEY." },
      { status: 503 }
    );
  }

  const response = NextResponse.json(
    { authenticated: true, subject },
    { headers: { "Cache-Control": "no-store" } }
  );

  response.cookies.set(ADMIN_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json(
    { authenticated: false },
    { headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
