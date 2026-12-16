"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Code2,
  Database,
  Download,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Table as TableIcon,
} from "lucide-react";

interface TablePayload {
  totalCount: number;
  returnedCount: number;
  rows: Record<string, unknown>[];
  error?: string;
}

interface AdminDatabaseResponse {
  source: string;
  authMethod?: string;
  authenticatedAs?: string;
  note?: string;
  queriedAt: string;
  counts: Record<string, number>;
  tables: Record<string, TablePayload>;
  summary?: Record<string, number>;
}

const TABLE_NAMES = [
  "users",
  "worker_profiles",
  "customer_profiles",
  "worker_availability",
  "job_requests",
  "reviews_and_ratings",
  "saved_workers",
  "platform_enquiries",
] as const;

export default function AdminDatabasePage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authSubject, setAuthSubject] = useState("");

  const [loginMode, setLoginMode] = useState<"key" | "supabase">("key");
  const [adminKey, setAdminKey] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTable, setActiveTable] = useState<string>("worker_profiles");
  const [cityFilter, setCityFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "json">("table");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<AdminDatabaseResponse | null>(null);

  const fetchDatabase = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      params.set("table", "all");
      if (cityFilter) params.set("city", cityFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(`/api/admin/database?${params.toString()}`, {
        credentials: "same-origin",
      });

      const payload = await res.json();
      if (res.status === 401 || res.status === 403) {
        setAuthenticated(false);
        setData(null);
        setError(payload.error || "Session expired. Please sign in again.");
      } else if (!res.ok) {
        setError(payload.error || `Request failed (${res.status})`);
        setData(null);
      } else {
        setAuthenticated(true);
        setData(payload as AdminDatabaseResponse);
      }
    } catch {
      setError("Network error while querying /api/admin/database.");
    } finally {
      setLoading(false);
    }
  }, [cityFilter, searchQuery]);

  // Check existing HttpOnly session on mount
  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { credentials: "same-origin" })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const json = (await res.json()) as {
            authenticated?: boolean;
            subject?: string;
          };
          if (json.authenticated) {
            setAuthenticated(true);
            setAuthSubject(json.subject || "admin");
            await fetchDatabase();
          }
        }
      })
      .catch(() => {
        // Not signed in yet
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [fetchDatabase]);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setError("");
    try {
      const body =
        loginMode === "key"
          ? { adminKey: adminKey.trim() }
          : { email: adminEmail.trim(), password: adminPassword };

      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        subject?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(json.error || "Administrator authentication failed.");
        return;
      }

      setAdminKey("");
      setAdminPassword("");
      setAuthenticated(true);
      setAuthSubject(json.subject || "admin");
      await fetchDatabase();
    } catch {
      setError("Failed to connect to authentication endpoint.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/admin/session", {
      method: "DELETE",
      credentials: "same-origin",
    });
    setAuthenticated(false);
    setAuthSubject("");
    setData(null);
    setError("");
  };

  const handleDownloadCsv = async () => {
    const params = new URLSearchParams();
    params.set("table", activeTable);
    params.set("format", "csv");
    if (cityFilter) params.set("city", cityFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());

    const res = await fetch(`/api/admin/database?${params.toString()}`, {
      credentials: "same-origin",
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kaamnear-${activeTable}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentTablePayload = data?.tables?.[activeTable];
  const rows = currentTablePayload?.rows ?? [];
  const columns =
    rows.length > 0
      ? Array.from(
          rows.reduce((set, row) => {
            Object.keys(row).forEach((k) => set.add(k));
            return set;
          }, new Set<string>())
        )
      : [];

  if (!authChecked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-slate-500">
        Checking administrator session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-[80vh] bg-slate-50 py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-900 text-white">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                Protected Portal
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Administrator Sign In
              </h1>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Authenticates via signed <code className="font-mono">HttpOnly</code>{" "}
            cookie (<code className="font-mono">POST /api/admin/session</code>).
            No keys are placed in URLs or browser storage.
          </p>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setLoginMode("key")}
              className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                loginMode === "key"
                  ? "bg-white text-blue-900 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Admin API Key
            </button>
            <button
              type="button"
              onClick={() => setLoginMode("supabase")}
              className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                loginMode === "supabase"
                  ? "bg-white text-blue-900 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Supabase Admin Login
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleAdminSignIn} className="space-y-4">
            {loginMode === "key" ? (
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Administrator Key
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={adminKey}
                    onChange={(e) => setAdminKey(e.target.value)}
                    placeholder="Enter ADMIN_API_KEY"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@kaamnear.in"
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-blue-900 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800 cursor-pointer disabled:opacity-60"
            >
              {authLoading ? "Verifying..." : "Open Database Inspector"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-900 text-white">
                <Database className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                  Administrator Portal
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Database Inspector
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authenticated as{" "}
                  <strong className="text-slate-700">
                    {data?.authenticatedAs || authSubject}
                  </strong>{" "}
                  via <code className="font-mono">{data?.authMethod || "session-cookie"}</code>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {data && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3.5 py-2 text-xs font-bold text-green-800">
                  <ShieldCheck className="h-4 w-4" />
                  {data.source}
                </div>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchDatabase();
            }}
            className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-12 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
          >
            <div className="sm:col-span-6 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any column across tables..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium"
              >
                <option value="">All Cities</option>
                <option value="Kakinada">Kakinada</option>
                <option value="Hyderabad">Hyderabad</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                {loading ? "Refreshing..." : "Refresh Data"}
              </button>
            </div>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {data?.note && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              {data.note}
            </div>
          )}
        </div>

        {/* Tables Explorer */}
        {data && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex flex-wrap gap-2">
                {TABLE_NAMES.map((tbl) => {
                  const count = data.counts?.[tbl] ?? 0;
                  const active = activeTable === tbl;
                  return (
                    <button
                      key={tbl}
                      type="button"
                      onClick={() => setActiveTable(tbl)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? "bg-blue-900 text-white border-blue-900"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-mono">{tbl}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                          active
                            ? "bg-blue-800 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                      viewMode === "table"
                        ? "bg-white text-blue-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    <TableIcon className="h-3.5 w-3.5" />
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("json")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                      viewMode === "json"
                        ? "bg-white text-blue-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    JSON
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {currentTablePayload?.error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Error querying {activeTable}: {currentTablePayload.error}
              </div>
            ) : rows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                No rows found in <code className="font-mono">{activeTable}</code>{" "}
                for the active filters.
              </div>
            ) : viewMode === "json" ? (
              <pre className="max-h-[520px] overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100 font-mono">
                {JSON.stringify(rows, null, 2)}
              </pre>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      {columns.map((col) => (
                        <th
                          key={col}
                          className="px-3.5 py-2.5 font-mono font-bold whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {rows.map((row, idx) => (
                      <tr
                        key={String(row.id ?? idx)}
                        className="hover:bg-slate-50"
                      >
                        {columns.map((col) => {
                          const val = row[col];
                          const display =
                            val === null || val === undefined
                              ? "—"
                              : typeof val === "object"
                              ? JSON.stringify(val)
                              : String(val);
                          return (
                            <td
                              key={col}
                              className="px-3.5 py-2.5 text-slate-800 max-w-xs truncate"
                              title={display}
                            >
                              {display}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
