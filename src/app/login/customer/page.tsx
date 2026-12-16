"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, Sparkles, UserCheck } from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";

export default function CustomerLoginPage() {
  const router = useRouter();
  const { loginCustomer, loginDemoCustomer } = useKaamNear();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await loginCustomer(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Login failed.");
      return;
    }
    router.push("/dashboard/customer");
  };

  const handleDemo = async () => {
    setError("");
    await loginDemoCustomer();
    router.push("/dashboard/customer");
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-900 text-white">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Customer Portal
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Customer Login
              </h1>
            </div>
          </div>

          {/* 1-Click Demo Login */}
          <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
              <Sparkles className="h-4 w-4" />
              Instant Demo Access
            </div>
            <p className="mt-1 text-xs text-blue-800">
              Try the customer experience immediately as{" "}
              <span className="font-semibold">Sai Kiran (Kakinada)</span>.
            </p>
            <button
              type="button"
              onClick={handleDemo}
              className="mt-3 w-full rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Sign in as Demo Customer
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Signing in..." : "Login to Customer Dashboard"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
            New to KaamNear?{" "}
            <Link
              href="/register/customer"
              className="font-bold text-blue-900 hover:underline"
            >
              Create Customer Account
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Are you a blue-collar worker looking for jobs?{" "}
          <Link
            href="/login/worker"
            className="font-bold text-blue-900 hover:underline"
          >
            Go to Worker Login Portal →
          </Link>
        </p>
      </div>
    </div>
  );
}
