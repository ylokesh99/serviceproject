"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, Lock, Mail, Sparkles } from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";

export default function WorkerLoginPage() {
  const router = useRouter();
  const { loginWorker, loginDemoWorker } = useKaamNear();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await loginWorker(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Login failed.");
      return;
    }
    router.push("/dashboard/worker");
  };

  const handleDemo = async () => {
    setError("");
    await loginDemoWorker();
    router.push("/dashboard/worker");
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-700 text-white">
              <Briefcase className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-green-700">
                Blue-Collar Worker Portal
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Worker Login
              </h1>
            </div>
          </div>

          {/* 1-Click Demo Worker Login */}
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-green-900">
              <Sparkles className="h-4 w-4" />
              Instant Demo Access
            </div>
            <p className="mt-1 text-xs text-green-800">
              Test the 1-click ON DUTY toggle & job inbox as{" "}
              <span className="font-semibold">
                Venkateswara Rao (Electrician, Kakinada)
              </span>
              .
            </p>
            <button
              type="button"
              onClick={handleDemo}
              className="mt-3 w-full rounded-xl bg-green-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-800 transition-colors cursor-pointer"
            >
              Sign in as Demo Worker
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
                Worker Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="worker@example.com"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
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
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Signing in..." : "Login to Worker Dashboard"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
            New worker on KaamNear?{" "}
            <Link
              href="/register/worker"
              className="font-bold text-green-700 hover:underline"
            >
              Register Your Worker Profile
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Looking to hire a worker?{" "}
          <Link
            href="/login/customer"
            className="font-bold text-blue-900 hover:underline"
          >
            Go to Customer Login Portal →
          </Link>
        </p>
      </div>
    </div>
  );
}
