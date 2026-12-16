"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Calendar,
  Clock,
  Eye,
  History,
  LocateFixed,
  MapPin,
  Search,
  Settings,
  ShieldAlert,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";
import { HYDERABAD_AREAS } from "@/data/locations";
import { WORKER_CATEGORIES } from "@/data/categories";
import {
  detectCurrentPersonLocation,
  resolveTypedLocation,
} from "@/lib/geolocation";
import { JobStatusBadge } from "@/components/StatusBadge";
import { WorkerCard } from "@/components/WorkerCard";
import { JobRequestModal } from "@/components/JobRequestModal";
import { ContactWorkerModal } from "@/components/ContactWorkerModal";
import type { WorkerProfile } from "@/types";

export default function CustomerDashboardPage() {
  const router = useRouter();
  const {
    hydrated,
    currentUser,
    currentCustomer,
    workers,
    jobRequests,
    loginDemoCustomer,
    updateCustomerProfile,
    setCustomerLocation,
    respondToJobRequest,
  } = useKaamNear();

  const [quickArea, setQuickArea] = useState(
    currentCustomer?.preferredArea || "Bhanugudi Junction"
  );
  const [quickCategory, setQuickCategory] = useState("All");
  const [locating, setLocating] = useState(false);

  // Profile Settings Form
  const [nameInput, setNameInput] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [areaInput, setAreaInput] = useState("Bhanugudi Junction");
  const [gpsCoords, setGpsCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [notesInput, setNotesInput] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState("");

  const [requestWorker, setRequestWorker] = useState<WorkerProfile | null>(null);
  const [contactWorker, setContactWorker] = useState<WorkerProfile | null>(null);

  const myRequests = useMemo(() => {
    if (!currentCustomer) return [];
    return jobRequests.filter((r) => r.customerId === currentCustomer.id);
  }, [jobRequests, currentCustomer]);

  const currentPending = myRequests.filter((r) => r.status === "pending");
  const acceptedRequests = myRequests.filter((r) => r.status === "accepted");
  const previousHires = myRequests.filter(
    (r) =>
      r.status === "completed" ||
      r.status === "rejected" ||
      r.status === "cancelled"
  );

  const savedWorkers = useMemo(() => {
    if (!currentCustomer) return [];
    return currentCustomer.savedWorkerIds
      .map((id) => workers.find((w) => w.id === id))
      .filter((w): w is WorkerProfile => Boolean(w));
  }, [currentCustomer, workers]);

  const recentlyViewed = useMemo(() => {
    if (!currentCustomer) return [];
    return currentCustomer.recentlyViewedWorkerIds
      .map((id) => workers.find((w) => w.id === id))
      .filter((w): w is WorkerProfile => Boolean(w));
  }, [currentCustomer, workers]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-slate-500">
        Loading Customer Dashboard...
      </div>
    );
  }

  // Protected Role Guard
  if (!currentUser || currentUser.role !== "customer" || !currentCustomer) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-900">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Customer Portal Access Only
          </h1>
          <p className="text-sm text-slate-600">
            {currentUser?.role === "worker"
              ? "You are currently logged in as a Worker. Please log out or sign in with a Customer account to access the Customer Dashboard."
              : "Sign in as a Customer to manage your job requests, saved workers, and local area preferences."}
          </p>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => loginDemoCustomer()}
              className="w-full rounded-xl bg-blue-900 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800 cursor-pointer"
            >
              Sign in as Demo Customer
            </button>
            <div className="flex gap-2.5">
              <Link
                href="/login/customer"
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                Customer Login
              </Link>
              <Link
                href="/register/customer"
                className="flex-1 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-900 hover:bg-blue-100"
              >
                Register Customer
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleQuickSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolved = await resolveTypedLocation(quickArea);
    setCustomerLocation(resolved.label, {
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      source: resolved.source,
    });
    const params = new URLSearchParams();
    params.set("location", resolved.label);
    if (quickCategory !== "All") {
      params.set("category", quickCategory);
    }
    router.push(`/workers?${params.toString()}`);
  };

  const handleUseGpsForSearch = async () => {
    setLocating(true);
    const res = await detectCurrentPersonLocation();
    setLocating(false);
    if (res.ok && res.location) {
      setQuickArea(res.location.label);
      setAreaInput(res.location.label);
      setGpsCoords({
        latitude: res.location.latitude,
        longitude: res.location.longitude,
      });
      setCustomerLocation(res.location.label, {
        latitude: res.location.latitude,
        longitude: res.location.longitude,
        source: "gps",
      });
      setSettingsSaved(`Location updated to your GPS position: ${res.location.label}`);
    }
  };

  const openSettings = () => {
    setNameInput(currentCustomer.fullName);
    setMobileInput(currentCustomer.mobileNumber);
    setAreaInput(currentCustomer.preferredArea);
    setGpsCoords(null);
    setNotesInput(currentCustomer.addressNotes || "");
    setSettingsOpen(true);
    setSettingsSaved("");
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolved = gpsCoords ?? (await resolveTypedLocation(areaInput));
    const nextArea = areaInput.trim() || currentCustomer.preferredArea;
    await updateCustomerProfile({
      fullName: nameInput.trim() || currentCustomer.fullName,
      mobileNumber: mobileInput.trim() || currentCustomer.mobileNumber,
      preferredArea: nextArea,
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      addressNotes: notesInput.trim(),
    });
    setQuickArea(nextArea);
    setSettingsOpen(false);
    setSettingsSaved("Customer settings & location updated!");
    setTimeout(() => setSettingsSaved(""), 3500);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Welcome & Quick Worker Search */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-800">
                <UserCheck className="h-4 w-4" />
                Customer Dashboard
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                Welcome, {currentCustomer.fullName}
              </h1>
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-blue-700" />
                Preferred Area:{" "}
                <strong className="text-slate-900">
                  {currentCustomer.preferredArea}, {currentCustomer.city}
                </strong>
              </p>
            </div>

            <button
              type="button"
              onClick={openSettings}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Settings className="h-4 w-4 text-blue-800" />
              Profile Settings
            </button>
          </div>

          {settingsSaved && (
            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-bold text-green-800">
              {settingsSaved}
            </div>
          )}

          {/* Profile Settings Drawer */}
          {settingsOpen && (
            <form
              onSubmit={saveSettings}
              className="mt-5 rounded-xl border border-blue-200 bg-blue-50/40 p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900">
                Customer Profile Settings
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={mobileInput}
                    onChange={(e) => setMobileInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Current / Preferred Area
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      list="cust-dash-areas"
                      value={areaInput}
                      onChange={(e) => {
                        setAreaInput(e.target.value);
                        setGpsCoords(null);
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      disabled={locating}
                      onClick={handleUseGpsForSearch}
                      className="rounded-xl bg-blue-100 px-2.5 py-2 text-xs font-bold text-blue-900 hover:bg-blue-200 shrink-0 cursor-pointer"
                      title="Use current GPS"
                    >
                      <LocateFixed className="h-4 w-4" />
                    </button>
                  </div>
                  <datalist id="cust-dash-areas">
                    {HYDERABAD_AREAS.map((a) => (
                      <option key={a.name} value={a.name} />
                    ))}
                  </datalist>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Saved Address / Landmark Notes
                </label>
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="e.g. Gate 2, near Image Hospital Road"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-900 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Save Settings
                </button>
              </div>
            </form>
          )}

          {/* Quick Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="sm:col-span-5 flex gap-2">
              <input
                type="text"
                list="cust-dash-areas"
                value={quickArea}
                onChange={(e) => setQuickArea(e.target.value)}
                placeholder="Enter your area or use GPS"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium"
              />
              <button
                type="button"
                onClick={handleUseGpsForSearch}
                disabled={locating}
                className="inline-flex items-center gap-1 rounded-xl bg-blue-100 px-3 py-2 text-xs font-bold text-blue-900 hover:bg-blue-200 shrink-0 cursor-pointer"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {locating ? "..." : "GPS"}
              </button>
            </div>
            <div className="sm:col-span-4">
              <select
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium"
              >
                <option value="All">All Available Trades</option>
                {WORKER_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 cursor-pointer"
              >
                <Search className="h-4 w-4" />
                Search Workers
              </button>
            </div>
          </form>

          {/* Summary KPI Row */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
              <p className="text-xs font-semibold text-orange-800">
                Pending Requests
              </p>
              <p className="text-2xl font-extrabold text-orange-950">
                {currentPending.length}
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
              <p className="text-xs font-semibold text-blue-800">
                Accepted Jobs
              </p>
              <p className="text-2xl font-extrabold text-blue-950">
                {acceptedRequests.length}
              </p>
            </div>
            <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
              <p className="text-xs font-semibold text-green-800">
                Previous Hires
              </p>
              <p className="text-2xl font-extrabold text-green-950">
                {previousHires.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-semibold text-slate-600">
                Saved Workers
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {savedWorkers.length}
              </p>
            </div>
          </div>
        </div>

        {/* Job Requests Sections */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Current Pending Requests */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" />
              Current Job Requests ({currentPending.length})
            </h2>
            {currentPending.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                No pending requests.{" "}
                <Link
                  href="/workers"
                  className="font-bold text-blue-900 hover:underline"
                >
                  Find an available worker →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {currentPending.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-orange-200 bg-orange-50/40 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {req.title}
                        </h3>
                        <p className="text-xs text-slate-600">
                          To{" "}
                          <Link
                            href={`/workers/${req.workerId}`}
                            className="font-bold text-blue-900 hover:underline"
                          >
                            {req.workerName}
                          </Link>{" "}
                          ({req.profession})
                        </p>
                      </div>
                      <JobStatusBadge status={req.status} />
                    </div>
                    <p className="text-xs text-slate-700">{req.description}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {req.preferredDate} at {req.preferredTime}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          respondToJobRequest(
                            req.id,
                            "cancelled",
                            "Cancelled by customer."
                          )
                        }
                        className="inline-flex items-center gap-1 font-bold text-red-700 hover:underline cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Request
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Accepted Requests */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-blue-800" />
              Accepted Requests ({acceptedRequests.length})
            </h2>
            {acceptedRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                Accepted worker confirmations will appear here.
              </div>
            ) : (
              <div className="space-y-3">
                {acceptedRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {req.title}
                        </h3>
                        <p className="text-xs text-slate-600">
                          Worker:{" "}
                          <Link
                            href={`/workers/${req.workerId}`}
                            className="font-bold text-blue-900 hover:underline"
                          >
                            {req.workerName}
                          </Link>{" "}
                          ({req.profession})
                        </p>
                      </div>
                      <JobStatusBadge status={req.status} />
                    </div>
                    {req.workerResponseNote && (
                      <div className="rounded-lg bg-white border border-blue-100 px-3 py-2 text-xs text-slate-700">
                        <strong className="text-blue-900">Worker note: </strong>
                        {req.workerResponseNote}
                      </div>
                    )}
                    <p className="text-xs font-semibold text-slate-700">
                      Scheduled: {req.preferredDate} at {req.preferredTime} •{" "}
                      {req.jobLocation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Previous Hires */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <History className="h-5 w-5 text-green-700" />
            Previous Hires & Request History ({previousHires.length})
          </h2>
          {previousHires.length === 0 ? (
            <p className="text-sm text-slate-500">
              Your completed, rejected, or cancelled requests will appear here.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {previousHires.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {req.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {req.workerName} ({req.profession}) • {req.preferredDate}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <JobStatusBadge status={req.status} />
                    <Link
                      href={`/workers/${req.workerId}`}
                      className="text-xs font-bold text-blue-900 hover:underline"
                    >
                      Re-book / Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Workers */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-blue-800" />
            Saved Workers ({savedWorkers.length})
          </h2>
          {savedWorkers.length === 0 ? (
            <p className="text-sm text-slate-500">
              Tap the bookmark icon on any worker card to save trusted professionals here.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedWorkers.map((w) => (
                <WorkerCard
                  key={w.id}
                  worker={w}
                  onContact={(worker) => setContactWorker(worker)}
                  onRequestJob={(worker) => setRequestWorker(worker)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Recently Viewed Workers */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Eye className="h-5 w-5 text-slate-700" />
            Recently Viewed Workers ({recentlyViewed.length})
          </h2>
          {recentlyViewed.length === 0 ? (
            <p className="text-sm text-slate-500">
              Workers whose profiles you inspect will show up here for quick access.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentlyViewed.map((w) => (
                <WorkerCard
                  key={w.id}
                  worker={w}
                  onContact={(worker) => setContactWorker(worker)}
                  onRequestJob={(worker) => setRequestWorker(worker)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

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
