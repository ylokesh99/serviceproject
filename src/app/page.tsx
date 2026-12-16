"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  ToggleRight,
  UserCheck,
} from "lucide-react";
import { WORKER_CATEGORIES } from "@/data/categories";
import { calculateDistanceKm, HYDERABAD_AREAS } from "@/data/locations";
import {
  detectCurrentPersonLocation,
  resolveTypedLocation,
} from "@/lib/geolocation";
import { useKaamNear } from "@/context/KaamNearContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { WorkerCard } from "@/components/WorkerCard";
import { JobRequestModal } from "@/components/JobRequestModal";
import { ContactWorkerModal } from "@/components/ContactWorkerModal";
import type { WorkerProfile } from "@/types";

export default function HomePage() {
  const router = useRouter();
  const {
    availableWorkers,
    activeLocation,
    activeCoords,
    setCustomerLocation,
    relocateDemoWorkersNearMe,
    currentUser,
  } = useKaamNear();

  const [locationInput, setLocationInput] = useState(activeLocation || "Kakinada");
  const [selectedProfession, setSelectedProfession] = useState("All");
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [requestWorker, setRequestWorker] = useState<WorkerProfile | null>(null);
  const [contactWorker, setContactWorker] = useState<WorkerProfile | null>(null);

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      if (activeCoords.label) {
        setLocationInput(activeCoords.label);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [activeCoords.label]);

  const nearbyAvailable = useMemo(() => {
    return availableWorkers
      .map((w) => ({
        worker: w,
        distance: calculateDistanceKm(
          activeCoords.latitude,
          activeCoords.longitude,
          w.latitude,
          w.longitude
        ),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 6);
  }, [availableWorkers, activeCoords]);

  const nearestDistance = nearbyAvailable[0]?.distance ?? 0;
  const isFarFromAvailable =
    availableWorkers.length > 0 && nearestDistance > 40;

  const handleUseMyLocation = async () => {
    setGeoError("");
    setLocating(true);
    const res = await detectCurrentPersonLocation();
    setLocating(false);
    if (!res.ok || !res.location) {
      setGeoError(res.error || "Unable to detect your location.");
      return;
    }
    setLocationInput(res.location.label);
    setCustomerLocation(res.location.label, {
      latitude: res.location.latitude,
      longitude: res.location.longitude,
      source: "gps",
    });
  };

  const handleHeroSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeoError("");
    const raw = locationInput.trim() || activeLocation || "Kakinada";
    let coords = activeCoords;
    if (raw !== activeCoords.label) {
      const resolved = await resolveTypedLocation(raw);
      setCustomerLocation(resolved.label, {
        latitude: resolved.latitude,
        longitude: resolved.longitude,
        source: resolved.source,
      });
      coords = resolved;
    }
    const params = new URLSearchParams();
    params.set("location", coords.label);
    if (selectedProfession !== "All") {
      params.set("category", selectedProfession);
    }
    router.push(`/workers?${params.toString()}`);
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-blue-50/80 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-1.5 text-xs font-bold text-green-800 mb-6">
              <span className="h-2.5 w-2.5 rounded-full bg-green-600 animate-pulse" />
              {availableWorkers.length} Skilled Workers Available Today • Centered on{" "}
              {activeCoords.label}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-blue-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Find Skilled Workers Near You, Right When You Need Them.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
              Discover trusted local electricians, plumbers, carpenters,
              painters, cleaners and more who are available to work today.
            </p>

            {/* Primary Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-blue-950/5"
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                {/* Location Search + GPS Button */}
                <div className="relative md:col-span-5 flex items-center">
                  <label htmlFor="hero-location" className="sr-only">
                    Location
                  </label>
                  <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-blue-800" />
                  <input
                    id="hero-location"
                    type="text"
                    list="hyderabad-hero-locations"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    placeholder="Your area, city or use GPS"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-28 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={locating}
                    title="Detect my current GPS location"
                    className="absolute right-2 inline-flex items-center gap-1 rounded-lg bg-blue-100 px-2.5 py-1.5 text-xs font-bold text-blue-900 hover:bg-blue-200 cursor-pointer disabled:opacity-60"
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    {locating ? "Locating..." : "Use GPS"}
                  </button>
                  <datalist id="hyderabad-hero-locations">
                    {HYDERABAD_AREAS.map((area) => (
                      <option key={area.name} value={area.name} />
                    ))}
                  </datalist>
                </div>

                {/* Profession Dropdown */}
                <div className="relative md:col-span-4">
                  <label htmlFor="hero-profession" className="sr-only">
                    Profession
                  </label>
                  <Briefcase className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-blue-800" />
                  <select
                    id="hero-profession"
                    value={selectedProfession}
                    onChange={(e) => setSelectedProfession(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 py-3 text-base font-medium text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  >
                    <option value="All">All Worker Categories</option>
                    {WORKER_CATEGORIES.map((cat) => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Search Button */}
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-blue-800 transition-colors cursor-pointer"
                  >
                    <Search className="h-5 w-5" />
                    Search
                  </button>
                </div>
              </div>

              {geoError && (
                <p className="mt-2 text-xs font-medium text-red-600 text-left px-1">
                  {geoError}
                </p>
              )}

              {/* Quick area chips */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 px-1 text-xs">
                <span className="font-semibold text-slate-500">Quick locations:</span>
                {[
                  "Kakinada",
                  "Bhanugudi Junction",
                  "Sarpavaram Junction",
                  "Gandhi Nagar",
                  "Jagannaickpur",
                  "Ramanayyapeta",
                ].map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        setLocationInput(area);
                        setCustomerLocation(area);
                      }}
                      className={`rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer ${
                        activeCoords.label === area
                          ? "bg-blue-900 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-900"
                      }`}
                    >
                      {area}
                    </button>
                  )
                )}
              </div>
            </form>

            {/* Dual Role CTA Bar */}
            {!currentUser && (
              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/login/customer"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-blue-900/20 bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-xs hover:bg-blue-50 transition-colors"
                >
                  <UserCheck className="h-4 w-4" />
                  Need a Worker? Customer Login
                </Link>
                <Link
                  href="/login/worker"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-green-700/20 bg-green-50 px-5 py-3 text-sm font-bold text-green-800 hover:bg-green-100 transition-colors"
                >
                  <ToggleRight className="h-4 w-4" />
                  Are You a Worker? Go On Duty
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Popular Worker Categories (All 13) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
              Browse By Trade
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Worker Categories
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-600">
              Tap any category to see local professionals who are available right now.
            </p>
          </div>
          <Link
            href="/workers"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-900 hover:text-blue-700"
          >
            View all workers
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {WORKER_CATEGORIES.map((cat) => {
            const count = availableWorkers.filter(
              (w) => w.profession === cat.name
            ).length;

            return (
              <Link
                key={cat.slug}
                href={`/workers?category=${encodeURIComponent(cat.name)}&location=${encodeURIComponent(activeCoords.label)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${cat.accentBg} ${cat.accentText} group-hover:scale-105 transition-transform`}
                    >
                      <CategoryIcon name={cat.iconName} className="h-5 w-5" />
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        count > 0
                          ? "bg-green-100 text-green-800"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {count} online
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-900">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {cat.description}
                  </p>
                </div>
                <p className="mt-3 text-xs font-semibold text-blue-800">
                  Avg {cat.typicalWage}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Currently Available Workers Nearby */}
      <section className="border-t border-slate-200 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800 mb-2">
                <span className="h-2 w-2 rounded-full bg-green-600" />
                Live Local Availability
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Available Workers Nearest to {activeCoords.label}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-slate-600">
                Sorted closest to {activeCoords.label}. Sample profiles are marked as Demo Data.
              </p>
            </div>
            <Link
              href="/workers"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 transition-colors shrink-0"
            >
              Explore All & Map View
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {isFarFromAvailable && (
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
              <div>
                <p className="font-bold">
                  Your location ({activeCoords.label}) is {nearestDistance} km away from the default Kakinada & Hyderabad demo profiles.
                </p>
                <p className="text-xs text-blue-800 mt-0.5">
                  Want to test nearby discovery right around your current location?
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  relocateDemoWorkersNearMe(
                    activeCoords.latitude,
                    activeCoords.longitude,
                    activeCoords.label
                  )
                }
                className="rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 shrink-0 cursor-pointer"
              >
                Place Demo Workers Near Me
              </button>
            </div>
          )}

          {nearbyAvailable.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-base font-semibold text-slate-700">
                No workers are currently marked available. Workers can go ON DUTY from the Worker Dashboard.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {nearbyAvailable.map(({ worker, distance }) => (
                <WorkerCard
                  key={worker.id}
                  worker={worker}
                  distanceKm={distance}
                  onContact={(w) => setContactWorker(w)}
                  onRequestJob={(w) => setRequestWorker(w)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
              Simple & Transparent
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
              How KaamNear Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Built for everyday simplicity — whether you are hiring a local technician or looking for today&apos;s work.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Customer Journey */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-900 text-white">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-blue-950">
                    For Customers
                  </h3>
                  <p className="text-sm text-slate-600">
                    Find & book nearby help in minutes
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {[
                  {
                    step: "1",
                    title: "Detect Your Location & Pick a Trade",
                    desc: "Use your current GPS location or enter any area, then filter by electrician, plumber, cleaner, or any of 13 categories.",
                  },
                  {
                    step: "2",
                    title: "Compare Real-Time Available Workers",
                    desc: "View exact distance from you, daily/hourly wage in ₹, experience, ratings, and map pins for workers on duty today.",
                  },
                  {
                    step: "3",
                    title: "Send a Job Request or Message Safely",
                    desc: "Describe the work, preferred date & time, and track when the worker accepts — with private phone numbers protected.",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-900 text-sm font-bold text-white">
                      {item.step}
                    </span>
                    <div>
                      <h4 className="font-bold text-slate-900">{item.title}</h4>
                      <p className="mt-0.5 text-sm text-slate-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <Link
                  href="/register/customer"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
                >
                  Create Customer Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Worker Journey */}
            <div className="rounded-2xl border border-green-200 bg-green-50/40 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-700 text-white">
                  <ToggleRight className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    For Blue-Collar Workers
                  </h3>
                  <p className="text-sm text-slate-600">
                    One-click availability, direct job requests
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {[
                  {
                    step: "1",
                    title: "Create Your Skill Profile & Location",
                    desc: "Add your trade, detect your service area via GPS, and set your expected daily or hourly wage and working hours.",
                  },
                  {
                    step: "2",
                    title: "Tap ON DUTY / AVAILABLE With 1 Click",
                    desc: "Switch your status ON whenever you are ready for work — your card immediately appears to nearby customers.",
                  },
                  {
                    step: "3",
                    title: "Accept Jobs & Track Earnings",
                    desc: "Review job location, work description, and budget before clicking Accept or Reject. Switch OFF DUTY anytime.",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-700 text-sm font-bold text-white">
                      {item.step}
                    </span>
                    <div>
                      <h4 className="font-bold text-slate-900">{item.title}</h4>
                      <p className="mt-0.5 text-sm text-slate-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <Link
                  href="/register/worker"
                  className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white hover:bg-green-800"
                >
                  Register as a Skilled Worker
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Trust Bar */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-green-600 shrink-0" />
              <div className="text-sm">
                <p className="font-bold text-slate-900">Real-Time Availability</p>
                <p className="text-slate-600">No wasted calls to busy workers</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-blue-800 shrink-0" />
              <div className="text-sm">
                <p className="font-bold text-slate-900">Privacy Protected</p>
                <p className="text-slate-600">Personal phone & home address stay private</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Sparkles className="h-6 w-6 text-amber-600 shrink-0" />
              <div className="text-sm">
                <p className="font-bold text-slate-900">Transparent ₹ Wages</p>
                <p className="text-slate-600">Clear daily & hourly expectations upfront</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <JobRequestModal
        worker={requestWorker}
        onClose={() => setRequestWorker(null)}
      />
      <ContactWorkerModal
        worker={contactWorker}
        onClose={() => setContactWorker(null)}
      />
    </div>
  );
}
