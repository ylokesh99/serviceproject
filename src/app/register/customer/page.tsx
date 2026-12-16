"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  LocateFixed,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
  UserCheck,
} from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";
import { HYDERABAD_AREAS } from "@/data/locations";
import {
  detectCurrentPersonLocation,
  resolveTypedLocation,
} from "@/lib/geolocation";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { registerCustomer } = useKaamNear();

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [preferredArea, setPreferredArea] = useState("Bhanugudi Junction");
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleDetectLocation = async () => {
    setError("");
    setLocating(true);
    const res = await detectCurrentPersonLocation();
    setLocating(false);
    if (!res.ok || !res.location) {
      setError(res.error || "Could not detect your GPS location.");
      return;
    }
    setPreferredArea(res.location.label);
    setCoords({
      latitude: res.location.latitude,
      longitude: res.location.longitude,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    const resolved = coords ?? (await resolveTypedLocation(preferredArea));
    const res = await registerCustomer({
      fullName,
      mobileNumber,
      email,
      password,
      preferredArea,
      latitude: resolved.latitude,
      longitude: resolved.longitude,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Registration failed.");
      return;
    }

    router.push("/dashboard/customer");
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-lg space-y-6">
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
                Create Customer Account
              </h1>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Your Current or Preferred Location *
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    list="cust-reg-areas"
                    value={preferredArea}
                    onChange={(e) => {
                      setPreferredArea(e.target.value);
                      setCoords(null);
                    }}
                    placeholder="Enter area, city or click Use GPS"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm bg-white focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                  <datalist id="cust-reg-areas">
                    {HYDERABAD_AREAS.map((area) => (
                      <option key={area.name} value={area.name} />
                    ))}
                  </datalist>
                </div>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-100 px-3.5 py-2.5 text-xs font-bold text-blue-900 hover:bg-blue-200 shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <LocateFixed className="h-4 w-4" />
                  {locating ? "Locating..." : "Use GPS"}
                </button>
              </div>
              {coords && (
                <p className="mt-1 text-xs font-medium text-green-700">
                  Location detected: {preferredArea}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Password * (min 6 characters)
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a secure password"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Creating Account..." : "Register & Find Workers"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
            Already have a customer account?{" "}
            <Link
              href="/login/customer"
              className="font-bold text-blue-900 hover:underline"
            >
              Login here
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Want to offer your trade skills instead?{" "}
          <Link
            href="/register/worker"
            className="font-bold text-green-700 hover:underline"
          >
            Register as a Blue-Collar Worker →
          </Link>
        </p>
      </div>
    </div>
  );
}
