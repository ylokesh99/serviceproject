import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const ADMIN_SESSION_COOKIE = "kaamnear_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export function getExpectedAdminKey(): string {
  const configured = process.env.ADMIN_API_KEY?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") {
    return "kaamnear-admin-dev";
  }
  return "";
}

function getSessionSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() || getExpectedAdminKey()
  );
}

export function verifySecretTimingSafe(
  provided: string,
  expected: string
): boolean {
  if (!provided || !expected) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function createAdminSessionToken(subject: string): string | null {
  const secret = getSessionSigningSecret();
  if (!secret) return null;

  const payload = Buffer.from(
    JSON.stringify({
      sub: subject,
      role: "admin",
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
    }),
    "utf8"
  ).toString("base64url");

  const sig = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string
): { valid: true; subject: string } | { valid: false } {
  const secret = getSessionSigningSecret();
  if (!secret || !token) return { valid: false };

  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return { valid: false };

  const expectedSig = createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");

  if (!verifySecretTimingSafe(sigB64, expectedSig)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { sub?: string; role?: string; exp?: number };

    if (
      parsed.role !== "admin" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return { valid: false };
    }
    return { valid: true, subject: parsed.sub || "admin" };
  } catch {
    return { valid: false };
  }
}

async function verifySupabaseUserIsAdmin(
  userId: string,
  appMetadata?: Record<string, unknown>
): Promise<boolean> {
  if (appMetadata?.role === "admin") return true;
  const adminClient = createSupabaseAdminClient();
  if (!adminClient) return false;
  const { data } = await adminClient
    .from("users")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  return data?.role === "admin";
}

export type AdminAuthResult =
  | {
      ok: true;
      method:
        | "session-cookie"
        | "x-admin-key"
        | "bearer-admin-key"
        | "supabase-jwt"
        | "supabase-session";
      subject: string;
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      error: string;
    };

/**
 * Authorizes an incoming administrator request using:
 * 1. Signed HttpOnly admin session cookie (kaamnear_admin_session)
 * 2. x-admin-key HTTP header
 * 3. Authorization: Bearer <ADMIN_API_KEY or Supabase admin JWT>
 * 4. Supabase SSR session cookie for a user with role='admin'
 *
 * Rejects URL query-string keys to prevent credential leakage in logs/referrers.
 */
export async function authorizeAdminRequest(
  request: NextRequest
): Promise<AdminAuthResult> {
  const expectedKey = getExpectedAdminKey();
  const hasSupabaseAdmin = isSupabaseAdminConfigured();

  if (!expectedKey && !hasSupabaseAdmin) {
    return {
      ok: false,
      status: 503,
      error:
        "Administrator authorization is not configured. Set ADMIN_API_KEY (or Supabase admin credentials) in environment variables.",
    };
  }

  // 1. Signed HttpOnly session cookie
  const cookieToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (cookieToken) {
    const verified = verifyAdminSessionToken(cookieToken);
    if (verified.valid) {
      return {
        ok: true,
        method: "session-cookie",
        subject: verified.subject,
      };
    }
  }

  // 2. x-admin-key header
  const headerKey = request.headers.get("x-admin-key")?.trim();
  if (headerKey) {
    if (expectedKey && verifySecretTimingSafe(headerKey, expectedKey)) {
      return { ok: true, method: "x-admin-key", subject: "admin-api-key" };
    }
    return {
      ok: false,
      status: 401,
      error: "Invalid administrator key.",
    };
  }

  // 3. Authorization: Bearer <token>
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (expectedKey && verifySecretTimingSafe(token, expectedKey)) {
      return {
        ok: true,
        method: "bearer-admin-key",
        subject: "admin-bearer-key",
      };
    }

    if (hasSupabaseAdmin) {
      const supabaseAdmin = createSupabaseAdminClient()!;
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && data.user) {
        const isAdmin = await verifySupabaseUserIsAdmin(
          data.user.id,
          data.user.app_metadata
        );
        if (isAdmin) {
          return {
            ok: true,
            method: "supabase-jwt",
            subject: data.user.email || data.user.id,
          };
        }
        return {
          ok: false,
          status: 403,
          error: "Forbidden: authenticated user does not have administrator role.",
        };
      }
    }

    return {
      ok: false,
      status: 401,
      error: "Invalid or expired Bearer token.",
    };
  }

  // 4. Supabase SSR session cookie (logged-in admin user)
  if (hasSupabaseAdmin) {
    const supabaseServer = await createSupabaseServerClient();
    if (supabaseServer) {
      const {
        data: { user },
      } = await supabaseServer.auth.getUser();
      if (user) {
        const isAdmin = await verifySupabaseUserIsAdmin(
          user.id,
          user.app_metadata
        );
        if (isAdmin) {
          return {
            ok: true,
            method: "supabase-session",
            subject: user.email || user.id,
          };
        }
        return {
          ok: false,
          status: 403,
          error: "Forbidden: administrator role required.",
        };
      }
    }
  }

  return {
    ok: false,
    status: 401,
    error:
      "Unauthorized. Sign in via /admin or provide Authorization: Bearer <ADMIN_API_KEY> / x-admin-key header.",
  };
}
