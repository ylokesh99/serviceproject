"use client";

import React, { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  Filter,
  LayoutGrid,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";
import { WORKER_CATEGORIES } from "@/data/categories";
import { calculateDistanceKm, HYDERABAD_AREAS } from "@/data/locations";
import {
  detectCurrentPersonLocation,
  resolveTypedLocation,
} from "@/lib/geolocation";
import { WorkerCard } from "@/components/WorkerCard";
import { JobRequestModal } from "@/components/JobRequestModal";
import { ContactWorkerModal } from "@/components/ContactWorkerModal";
import type { WorkerProfile } from "@/types";

const WorkersMap = dynamic(
  () => import("@/components/WorkersMap").then((m) => m.WorkersMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-500">
        Loading interactive map...
      </div>
    ),
  }
);

function FindWorkersContent() {
  const searchParams = useSearchParams();
  const {
    workers,
    activeCoords,
    setCustomerLocation,
    relocateDemoWorkersNearMe,
    resetDemoData,
  } = useKaamNear();

  const initialCategory = searchParams.get("category") || "All";
  const paramLocation = searchParams.get("location");
  const initialLocation = paramLocation || activeCoords.label || "Kakinada";

  const [locationInput, setLocationInput] = useState(initialLocation);
  const lastParamLocationRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (paramLocation && paramLocation !== lastParamLocationRef.current) {
      lastParamLocationRef.current = paramLocation;
      if (paramLocation === activeCoords.label) return;
      let cancelled = false;
      resolveTypedLocation(paramLocation).then((resolved) => {
        if (cancelled) return;
        setLocationInput(resolved.label);
        setCustomerLocation(resolved.label, {
          latitude: resolved.latitude,
          longitude: resolved.longitude,
          source: resolved.source,
        });
      });
      return () => {
        cancelled = true;
      };
    }

    if (!paramLocation && activeCoords.label) {
      const id = window.setTimeout(() => {
        setLocationInput(activeCoords.label);
      }, 0);
      return () => window.clearTimeout(id);
    }
  }, [paramLocation, activeCoords.label, setCustomerLocation]);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [distanceFilter, setDistanceFilter] = useState<number>(20); // 1, 5, 10, 20, or 0 for Any
  const [availableOnly, setAvailableOnly] = useState(true);
  const [maxWage, setMaxWage] = useState<number>(1500);
  const [minExperience, setMinExperience] = useState<number>(0);
  const [minRating, setMinRating] = useState<number>(0);
  const [searchText, setSearchText] = useState("");
  const [viewMode, setViewMode] = useState<"split" | "grid" | "map">("split");

  const [requestWorker, setRequestWorker] = useState<WorkerProfile | null>(null);
  const [contactWorker, setContactWorker] = useState<WorkerProfile | null>(null);

  const allSortedByDistance = useMemo(() => {
    return workers
      .map((worker) => ({
        worker,
        distanceKm: calculateDistanceKm(
          activeCoords.latitude,
          activeCoords.longitude,
          worker.latitude,
          worker.longitude
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [workers, activeCoords]);

  const filteredWorkers = useMemo(() => {
    return allSortedByDistance.filter(({ worker, distanceKm }) => {
      if (availableOnly && !worker.isAvailable) return false;
      if (categoryFilter !== "All" && worker.profession !== categoryFilter) {
        return false;
      }
      if (distanceFilter > 0 && distanceKm > distanceFilter) return false;
      if (worker.wageAmount > maxWage) return false;
      if (worker.experienceYears < minExperience) return false;
      if (worker.ratingAvg < minRating) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        const match =
          worker.fullName.toLowerCase().includes(q) ||
          worker.profession.toLowerCase().includes(q) ||
          worker.serviceArea.toLowerCase().includes(q) ||
          worker.skills.some((s) => s.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [
    allSortedByDistance,
    availableOnly,
    categoryFilter,
    distanceFilter,
    maxWage,
    minExperience,
    minRating,
    searchText,
  ]);

  const nearestAvailableDistance = useMemo(() => {
    const first = allSortedByDistance.find((x) => x.worker.isAvailable);
    return first?.distanceKm ?? 0;
  }, [allSortedByDistance]);

  const isFarFromDemo = nearestAvailableDistance > 40;

  const handleDetectMyLocation = async () => {
    setGeoMessage("");
    setLocating(true);
    const res = await detectCurrentPersonLocation();
    setLocating(false);
    if (!res.ok || !res.location) {
      setGeoMessage(res.error || "Unable to detect your location.");
      return;
    }
    setLocationInput(res.location.label);
    setCustomerLocation(res.location.label, {
      latitude: res.location.latitude,
      longitude: res.location.longitude,
      source: "gps",
    });
    setGeoMessage(`Centered on your GPS location: ${res.location.label}`);
  };

  const handleApplyTypedLocation = async () => {
    setGeoMessage("");
    const resolved = await resolveTypedLocation(locationInput);
    setLocationInput(resolved.label);
    setCustomerLocation(resolved.label, {
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      source: resolved.source,
    });
  };

  const handleResetFilters = () => {
    setLocationInput("Kakinada");
    setCustomerLocation("Kakinada");
    setCategoryFilter("All");
    setDistanceFilter(20);
    setAvailableOnly(true);
    setMaxWage(1500);
    setMinExperience(0);
    setMinRating(0);
    setSearchText("");
    setGeoMessage("");
  };

  return (
    <div className="min-h-screen bg-slate-50/60">
      {/* Header Banner */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800 mb-2">
                <span className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
                Live Location-Based Availability
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-950">
                Find Available Workers Near You
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Showing{" "}
                <span className="font-bold text-slate-900">
                  {filteredWorkers.length}
                </span>{" "}
                {availableOnly ? "available" : ""} workers near{" "}
                <span className="font-semibold text-blue-900">
                  {activeCoords.label}
                </span>
              </p>
            </div>

            {/* View Toggle */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 self-start">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === "split"
                    ? "bg-white text-blue-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Cards + Map
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white text-blue-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards Only
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === "map"
                    ? "bg-white text-blue-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map View
              </button>
            </div>
          </div>

          {/* Search & Filters Bar */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              {/* Keyword search */}
              <div className="relative lg:col-span-3">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search skill, name, trade..."
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              {/* Dynamic Location + Use My GPS */}
              <div className="lg:col-span-5 flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-blue-800" />
                  <input
                    type="text"
                    list="workers-location-presets"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleApplyTypedLocation();
                      }
                    }}
                    placeholder="Enter your locality or city..."
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-16 py-2.5 text-sm font-medium focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyTypedLocation}
                    className="absolute right-1.5 top-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    Set
                  </button>
                  <datalist id="workers-location-presets">
                    {HYDERABAD_AREAS.map((area) => (
                      <option key={area.name} value={area.name} />
                    ))}
                  </datalist>
                </div>
                <button
                  type="button"
                  onClick={handleDetectMyLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-blue-800 shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <LocateFixed className="h-4 w-4" />
                  {locating ? "Locating..." : "My Location"}
                </button>
              </div>

              {/* Category */}
              <div className="relative lg:col-span-2">
                <Filter className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm font-medium focus:border-blue-700 focus:outline-none"
                >
                  <option value="All">All Trades</option>
                  {WORKER_CATEGORIES.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Distance Radius */}
              <div className="lg:col-span-2">
                <select
                  value={distanceFilter}
                  onChange={(e) => setDistanceFilter(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium focus:border-blue-700 focus:outline-none"
                >
                  <option value={1}>Within 1 km</option>
                  <option value={5}>Within 5 km</option>
                  <option value={10}>Within 10 km</option>
                  <option value={20}>Within 20 km</option>
                  <option value={0}>Any Distance</option>
                </select>
              </div>
            </div>

            {geoMessage && (
              <p className="text-xs font-semibold text-blue-900">{geoMessage}</p>
            )}

            {/* Secondary Filters Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-center pt-2 border-t border-slate-200/80">
              {/* Max Wage */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Max Charge</span>
                  <span className="text-blue-900 font-bold">₹{maxWage}</span>
                </div>
                <input
                  type="range"
                  min={300}
                  max={1500}
                  step={50}
                  value={maxWage}
                  onChange={(e) => setMaxWage(Number(e.target.value))}
                  className="w-full accent-blue-900 cursor-pointer"
                />
              </div>

              {/* Experience */}
              <div>
                <select
                  value={minExperience}
                  onChange={(e) => setMinExperience(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium"
                >
                  <option value={0}>Experience: Any</option>
                  <option value={3}>3+ years experience</option>
                  <option value={5}>5+ years experience</option>
                  <option value={8}>8+ years experience</option>
                </select>
              </div>

              {/* Rating */}
              <div>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium"
                >
                  <option value={0}>Rating: All</option>
                  <option value={4.5}>4.5 ★ & above</option>
                  <option value={4.8}>4.8 ★ & above</option>
                </select>
              </div>

              {/* Available Now & Reset */}
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={availableOnly}
                    onChange={(e) => setAvailableOnly(e.target.checked)}
                    className="h-4 w-4 rounded accent-green-700"
                  />
                  Available Now Only
                </label>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>
          </div>

          {isFarFromDemo && (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
              <div>
                <p className="font-bold">
                  Your location ({activeCoords.label}) is {nearestAvailableDistance} km from the default Kakinada & Hyderabad demo profiles.
                </p>
                <p className="text-xs text-blue-800 mt-0.5">
                  Place the demo workers around {activeCoords.label} to test local distance filters (1–20 km) and map pins near you, or switch distance to Any Distance.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    relocateDemoWorkersNearMe(
                      activeCoords.latitude,
                      activeCoords.longitude,
                      activeCoords.label
                    )
                  }
                  className="rounded-xl bg-blue-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Place Demo Workers Near Me
                </button>
                <button
                  type="button"
                  onClick={() => setDistanceFilter(0)}
                  className="rounded-xl border border-blue-300 bg-white px-4 py-2 text-xs font-bold text-blue-900 hover:bg-blue-100 cursor-pointer"
                >
                  Show Any Distance
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Area */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {viewMode === "map" && (
          <div className="space-y-4">
            <WorkersMap
              centerLat={activeCoords.latitude}
              centerLng={activeCoords.longitude}
              centerLabel={activeCoords.label}
              radiusKm={distanceFilter > 0 ? distanceFilter : null}
              workers={filteredWorkers}
              onSelectWorker={(w) => setRequestWorker(w)}
            />
          </div>
        )}

        {viewMode === "split" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 space-y-4">
              {filteredWorkers.length === 0 ? (
                <EmptyState
                  onReset={handleResetFilters}
                  onShowAllDistance={() => setDistanceFilter(0)}
                  onPlaceNearMe={
                    isFarFromDemo
                      ? () =>
                          relocateDemoWorkersNearMe(
                            activeCoords.latitude,
                            activeCoords.longitude,
                            activeCoords.label
                          )
                      : undefined
                  }
                  onRestoreHyderabad={() => {
                    resetDemoData();
                    setLocationInput("Kakinada");
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {filteredWorkers.map(({ worker, distanceKm }) => (
                    <WorkerCard
                      key={worker.id}
                      worker={worker}
                      distanceKm={distanceKm}
                      onContact={(w) => setContactWorker(w)}
                      onRequestJob={(w) => setRequestWorker(w)}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <WorkersMap
                centerLat={activeCoords.latitude}
                centerLng={activeCoords.longitude}
                centerLabel={activeCoords.label}
                radiusKm={distanceFilter > 0 ? distanceFilter : null}
                workers={filteredWorkers}
                onSelectWorker={(w) => setRequestWorker(w)}
              />
            </div>
          </div>
        )}

        {viewMode === "grid" && (
          <>
            {filteredWorkers.length === 0 ? (
              <EmptyState
                onReset={handleResetFilters}
                onShowAllDistance={() => setDistanceFilter(0)}
                onPlaceNearMe={
                  isFarFromDemo
                    ? () =>
                        relocateDemoWorkersNearMe(
                          activeCoords.latitude,
                          activeCoords.longitude,
                          activeCoords.label
                        )
                    : undefined
                }
                onRestoreHyderabad={() => {
                  resetDemoData();
                  setLocationInput("Kakinada");
                }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredWorkers.map(({ worker, distanceKm }) => (
                  <WorkerCard
                    key={worker.id}
                    worker={worker}
                    distanceKm={distanceKm}
                    onContact={(w) => setContactWorker(w)}
                    onRequestJob={(w) => setRequestWorker(w)}
                  />
                ))}
              </div>
            )}
          </>
        )}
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

function EmptyState({
  onReset,
  onShowAllDistance,
  onPlaceNearMe,
}: {
  onReset: () => void;
  onShowAllDistance: () => void;
  onPlaceNearMe?: () => void;
  onRestoreHyderabad?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-4">
      <p className="text-lg font-bold text-slate-900">
        No available workers found within this radius
      </p>
      <p className="text-sm text-slate-600 max-w-md mx-auto">
        Try expanding your distance filter, or place the demo workers around your
        selected location to explore local filtering.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {onPlaceNearMe && (
          <button
            type="button"
            onClick={onPlaceNearMe}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 cursor-pointer"
          >
            <LocateFixed className="h-4 w-4" />
            Place Demo Workers Near Me
          </button>
        )}
        <button
          type="button"
          onClick={onShowAllDistance}
          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-bold text-blue-900 hover:bg-blue-100 cursor-pointer"
        >
          Show Any Distance
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Reset All Filters
        </button>
      </div>
    </div>
  );
}

export default function FindWorkersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-slate-500">
          Loading local workers...
        </div>
      }
    >
      <FindWorkersContent />
    </Suspense>
  );
}
