"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  IndianRupee,
  LocateFixed,
  MapPin,
  MessageSquare,
  Power,
  Send,
  ShieldAlert,
  Star,
  UserCheck,
  X,
} from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";
import { JobStatusBadge } from "@/components/StatusBadge";
import { WORKER_CATEGORIES } from "@/data/categories";
import { HYDERABAD_AREAS } from "@/data/locations";
import {
  detectCurrentPersonLocation,
  resolveTypedLocation,
} from "@/lib/geolocation";
import type { WageUnit, WorkerCategory } from "@/types";

export default function WorkerDashboardPage() {
  const {
    hydrated,
    currentUser,
    currentWorker,
    jobRequests,
    enquiries,
    loginDemoWorker,
    toggleWorkerAvailability,
    updateWorkerAvailabilitySlot,
    updateWorkerProfile,
    respondToJobRequest,
    replyEnquiry,
  } = useKaamNear();

  const [today, setToday] = useState("2026-12-16");

  // Schedule form state
  const [slotDate, setSlotDate] = useState("2026-12-16");

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      const current = new Date().toISOString().split("T")[0];
      setToday(current);
      setSlotDate(current);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  const [slotAvailable, setSlotAvailable] = useState(true);
  const [slotStart, setSlotStart] = useState("08:00");
  const [slotEnd, setSlotEnd] = useState("19:00");
  const [scheduleSaved, setScheduleSaved] = useState("");

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState("");
  const [editProfession, setEditProfession] =
    useState<WorkerCategory>("Electricians");
  const [editArea, setEditArea] = useState("Bhanugudi Junction");
  const [editCoords, setEditCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [editWage, setEditWage] = useState("850");
  const [editWageUnit, setEditWageUnit] = useState<WageUnit>("day");
  const [editExp, setEditExp] = useState("5");
  const [editStart, setEditStart] = useState("08:00");
  const [editEnd, setEditEnd] = useState("19:00");
  const [editSkills, setEditSkills] = useState("");
  const [editBio, setEditBio] = useState("");
  const [profileSavedMsg, setProfileSavedMsg] = useState("");

  // Reply state per enquiry
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [jobNotes, setJobNotes] = useState<Record<string, string>>({});

  const workerJobs = useMemo(() => {
    if (!currentWorker) return [];
    return jobRequests.filter((j) => j.workerId === currentWorker.id);
  }, [jobRequests, currentWorker]);

  const pendingJobs = workerJobs.filter((j) => j.status === "pending");
  const acceptedJobs = workerJobs.filter((j) => j.status === "accepted");
  const completedJobs = workerJobs.filter((j) => j.status === "completed");
  const otherJobs = workerJobs.filter(
    (j) => j.status === "rejected" || j.status === "cancelled"
  );

  const workerEnquiries = useMemo(() => {
    if (!currentWorker) return [];
    return enquiries.filter((e) => e.workerId === currentWorker.id);
  }, [enquiries, currentWorker]);

  const totalEarnings = useMemo(() => {
    return completedJobs.reduce(
      (sum, job) => sum + (job.estimatedBudget || currentWorker?.wageAmount || 0),
      0
    );
  }, [completedJobs, currentWorker]);

  const completionPercent = useMemo(() => {
    if (!currentWorker) return 0;
    let score = 0;
    if (currentWorker.fullName) score += 15;
    if (currentWorker.photoUrl) score += 15;
    if (currentWorker.profession) score += 15;
    if (currentWorker.skills.length > 0) score += 15;
    if (currentWorker.serviceArea) score += 10;
    if (currentWorker.wageAmount > 0) score += 10;
    if (currentWorker.bio.trim().length > 10) score += 10;
    if (currentWorker.languages.length > 0) score += 10;
    return score;
  }, [currentWorker]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-slate-500">
        Loading Worker Dashboard...
      </div>
    );
  }

  // Protected Role Guard
  if (!currentUser || currentUser.role !== "worker" || !currentWorker) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Worker Portal Access Only
          </h1>
          <p className="text-sm text-slate-600">
            {currentUser?.role === "customer"
              ? "You are currently logged in as a Customer. Please log out or sign in with a Blue-Collar Worker account to access the Worker Dashboard."
              : "Please log in with your Worker account to manage your duty status and incoming job requests."}
          </p>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => loginDemoWorker()}
              className="w-full rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white hover:bg-green-800 cursor-pointer"
            >
              Sign in as Demo Worker
            </button>
            <div className="flex gap-2.5">
              <Link
                href="/login/worker"
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                Worker Login
              </Link>
              <Link
                href="/register/worker"
                className="flex-1 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-bold text-green-800 hover:bg-green-100"
              >
                Register Worker
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const startEditing = () => {
    setEditFullName(currentWorker.fullName);
    setEditProfession(currentWorker.profession);
    setEditArea(currentWorker.serviceArea);
    setEditCoords(null);
    setEditWage(String(currentWorker.wageAmount));
    setEditWageUnit(currentWorker.wageUnit);
    setEditExp(String(currentWorker.experienceYears));
    setEditStart(currentWorker.workingHoursStart);
    setEditEnd(currentWorker.workingHoursEnd);
    setEditSkills(currentWorker.skills.join(", "));
    setEditBio(currentWorker.bio);
    setEditingProfile(true);
    setProfileSavedMsg("");
  };

  const saveProfileEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolved = editCoords ?? (await resolveTypedLocation(editArea));
    await updateWorkerProfile(currentWorker.id, {
      fullName: editFullName.trim() || currentWorker.fullName,
      profession: editProfession,
      serviceArea: editArea.trim() || currentWorker.serviceArea,
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      wageAmount: Number(editWage) || currentWorker.wageAmount,
      wageUnit: editWageUnit,
      experienceYears: Number(editExp) || 0,
      workingHoursStart: editStart,
      workingHoursEnd: editEnd,
      skills: editSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      bio: editBio.trim(),
    });
    setEditingProfile(false);
    setProfileSavedMsg("Profile updated! Customers see your updated rate & details.");
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateWorkerAvailabilitySlot(currentWorker.id, {
      date: slotDate,
      isAvailable: slotAvailable,
      startTime: slotStart,
      endTime: slotEnd,
    });
    setScheduleSaved(`Saved availability for ${slotDate}.`);
    setTimeout(() => setScheduleSaved(""), 3500);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top Welcome & One-Click Duty Toggle Hero */}
        <div
          className={`rounded-2xl border-2 p-6 sm:p-8 shadow-xs transition-colors ${
            currentWorker.isAvailable
              ? "border-green-300 bg-gradient-to-r from-green-50 via-white to-white"
              : "border-slate-300 bg-white"
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <img
                src={currentWorker.photoUrl}
                alt={currentWorker.fullName}
                className="h-20 w-20 rounded-2xl object-cover border border-slate-200 bg-slate-100 shrink-0"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                    Worker Dashboard
                  </span>
                  {currentWorker.isDemo && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 border border-slate-200">
                      Demo Account
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
                  Welcome, {currentWorker.fullName}
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  {currentWorker.profession} • {currentWorker.serviceArea},{" "}
                  {currentWorker.city} •{" "}
                  <span className="font-bold text-blue-900">
                    ₹{currentWorker.wageAmount}/{currentWorker.wageUnit}
                  </span>
                </p>
              </div>
            </div>

            {/* Large 1-Click Availability Switch */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs min-w-[290px]">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 text-center">
                One-Click Duty Status
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleWorkerAvailability(currentWorker.id, true)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold transition-all cursor-pointer ${
                    currentWorker.isAvailable
                      ? "bg-green-600 text-white shadow-md ring-2 ring-green-600/30"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-green-50 hover:text-green-800"
                  }`}
                >
                  <Power className="h-4 w-4" />
                  ON DUTY
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleWorkerAvailability(currentWorker.id, false)
                  }
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold transition-all cursor-pointer ${
                    !currentWorker.isAvailable
                      ? "bg-slate-800 text-white shadow-md"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <X className="h-4 w-4" />
                  NOT AVAILABLE
                </button>
              </div>
              <p className="mt-2.5 text-center text-xs font-medium text-slate-600">
                {currentWorker.isAvailable ? (
                  <span className="text-green-700 font-semibold">
                    Visible to local customers in Find Workers right now.
                  </span>
                ) : (
                  <span className="text-slate-600">
                    Hidden from customer search results until switched ON.
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Profile Completion Bar + Stats */}
          <div className="mt-6 pt-5 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-center">
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
                <span>Profile Completion</span>
                <span className="text-blue-900">{completionPercent}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-900 transition-all"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl bg-orange-50 border border-orange-200 px-4 py-2.5">
              <p className="text-xs font-semibold text-orange-800">New Requests</p>
              <p className="text-xl font-extrabold text-orange-950">
                {pendingJobs.length}
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5">
              <p className="text-xs font-semibold text-blue-800">Accepted Jobs</p>
              <p className="text-xl font-extrabold text-blue-950">
                {acceptedJobs.length}
              </p>
            </div>

            <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-2.5">
              <p className="text-xs font-semibold text-green-800">
                Completed & Earnings
              </p>
              <p className="text-xl font-extrabold text-green-950">
                {currentWorker.completedJobsCount} • ₹{totalEarnings}
              </p>
            </div>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Job Requests & Enquiries */}
          <div className="lg:col-span-7 space-y-6">
            {/* New Job Requests */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                  New Job Requests ({pendingJobs.length})
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  Accept or reject requests
                </span>
              </div>

              {pendingJobs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                  No pending requests right now. Make sure your status is{" "}
                  <strong>ON DUTY</strong> so nearby customers can send requests!
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingJobs.map((job) => (
                    <div
                      key={job.id}
                      className="rounded-xl border border-orange-200 bg-orange-50/40 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-slate-900">
                            {job.title}
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            From{" "}
                            <span className="font-semibold text-slate-900">
                              {job.customerName}
                            </span>
                          </p>
                        </div>
                        <JobStatusBadge status={job.status} />
                      </div>

                      <p className="text-sm text-slate-700">{job.description}</p>

                      <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-700">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-blue-700" />
                          {job.jobLocation}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-500" />
                          {job.preferredDate} at {job.preferredTime}
                        </span>
                        {job.estimatedBudget && (
                          <span className="inline-flex items-center gap-1 font-bold text-blue-900">
                            <IndianRupee className="h-3.5 w-3.5" />
                            Offer: ₹{job.estimatedBudget}
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        value={jobNotes[job.id] || ""}
                        onChange={(e) =>
                          setJobNotes((prev) => ({
                            ...prev,
                            [job.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional message to customer (e.g. arrival time)..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      />

                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            respondToJobRequest(
                              job.id,
                              "accepted",
                              jobNotes[job.id] || "Accepted! See you at the scheduled time."
                            )
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-800 cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                          Accept Job
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondToJobRequest(
                              job.id,
                              "rejected",
                              jobNotes[job.id] || "Unavailable for this slot."
                            )
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Accepted Jobs */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Accepted Jobs ({acceptedJobs.length})
              </h2>
              {acceptedJobs.length === 0 ? (
                <p className="text-sm text-slate-500">No active accepted jobs.</p>
              ) : (
                <div className="space-y-3">
                  {acceptedJobs.map((job) => (
                    <div
                      key={job.id}
                      className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900">
                            {job.title}
                          </h3>
                          <JobStatusBadge status={job.status} />
                        </div>
                        <p className="text-xs text-slate-600">
                          Customer: {job.customerName} • {job.jobLocation}
                        </p>
                        <p className="text-xs font-semibold text-blue-900">
                          {job.preferredDate} at {job.preferredTime} • ₹
                          {job.estimatedBudget || currentWorker.wageAmount}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          respondToJobRequest(
                            job.id,
                            "completed",
                            "Work completed successfully."
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Mark Completed
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Previous Completed Jobs & Earnings */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Previous Jobs & History ({completedJobs.length + otherJobs.length})
                </h2>
                <span className="rounded-xl bg-green-50 border border-green-200 px-3 py-1 text-xs font-bold text-green-800">
                  Recorded Earnings: ₹{totalEarnings}
                </span>
              </div>

              {completedJobs.length + otherJobs.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No completed or past jobs recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {[...completedJobs, ...otherJobs].map((job) => (
                    <div
                      key={job.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{job.title}</p>
                        <p className="text-xs text-slate-500">
                          {job.customerName} • {job.jobLocation} • {job.preferredDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-800">
                          ₹{job.estimatedBudget || currentWorker.wageAmount}
                        </span>
                        <JobStatusBadge status={job.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Customer Enquiries */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-blue-800" />
                Recent Customer Enquiries ({workerEnquiries.length})
              </h2>
              {workerEnquiries.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No customer messages yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {workerEnquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">
                          {enq.customerName}
                        </span>
                        <span className="text-slate-500">Platform Enquiry</span>
                      </div>
                      <p className="text-sm text-slate-800">{enq.message}</p>
                      {enq.reply ? (
                        <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs text-slate-700">
                          <span className="font-bold text-blue-900">Your reply: </span>
                          {enq.reply}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[enq.id] || ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [enq.id]: e.target.value,
                              }))
                            }
                            placeholder="Write a quick reply..."
                            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const txt = replyDrafts[enq.id];
                              if (txt?.trim()) replyEnquiry(enq.id, txt);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-blue-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Reply
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 cols: Schedule & Profile/Wage Settings */}
          <div className="lg:col-span-5 space-y-6">
            {/* Availability Dates & Hours */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-green-700" />
                <h2 className="text-lg font-extrabold text-slate-900">
                  Set Dates & Working Hours
                </h2>
              </div>

              <form onSubmit={handleSaveSlot} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Date (Today or Upcoming)
                  </label>
                  <input
                    type="date"
                    min={today}
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={slotStart}
                      onChange={(e) => setSlotStart(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={slotEnd}
                      onChange={(e) => setSlotEnd(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slotAvailable}
                    onChange={(e) => setSlotAvailable(e.target.checked)}
                    className="h-4 w-4 accent-green-700"
                  />
                  Available on this date
                </label>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Save Schedule Slot
                </button>
                {scheduleSaved && (
                  <p className="text-xs font-semibold text-green-700">
                    {scheduleSaved}
                  </p>
                )}
              </form>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Your Upcoming Dates
                </p>
                {currentWorker.availabilitySchedule.map((s) => (
                  <div
                    key={s.date}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-slate-800">
                      {s.date} ({s.startTime}–{s.endTime})
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        s.isAvailable
                          ? "bg-green-100 text-green-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {s.isAvailable ? "Available" : "Off"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Edit Wage & Professional Details */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-blue-800" />
                  Profile & Expected Wage
                </h2>
                {!editingProfile && (
                  <button
                    type="button"
                    onClick={startEditing}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Details
                  </button>
                )}
              </div>

              {profileSavedMsg && (
                <div className="rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5 text-xs font-semibold text-green-800">
                  {profileSavedMsg}
                </div>
              )}

              {editingProfile ? (
                <form onSubmit={saveProfileEdits} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Profession
                      </label>
                      <select
                        value={editProfession}
                        onChange={(e) =>
                          setEditProfession(e.target.value as WorkerCategory)
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        {WORKER_CATEGORIES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Service Area
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          list="worker-dash-areas"
                          value={editArea}
                          onChange={(e) => {
                            setEditArea(e.target.value);
                            setEditCoords(null);
                          }}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        />
                        <button
                          type="button"
                          disabled={locating}
                          onClick={async () => {
                            setLocating(true);
                            const res = await detectCurrentPersonLocation();
                            setLocating(false);
                            if (res.ok && res.location) {
                              setEditArea(res.location.label);
                              setEditCoords({
                                latitude: res.location.latitude,
                                longitude: res.location.longitude,
                              });
                            }
                          }}
                          title="Use my current GPS location"
                          className="rounded-xl bg-green-100 px-2.5 py-2 text-xs font-bold text-green-900 hover:bg-green-200 shrink-0 cursor-pointer"
                        >
                          <LocateFixed className="h-4 w-4" />
                        </button>
                      </div>
                      <datalist id="worker-dash-areas">
                        {HYDERABAD_AREAS.map((a) => (
                          <option key={a.name} value={a.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Expected Wage (₹)
                      </label>
                      <input
                        type="number"
                        value={editWage}
                        onChange={(e) => setEditWage(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Unit
                      </label>
                      <select
                        value={editWageUnit}
                        onChange={(e) =>
                          setEditWageUnit(e.target.value as WageUnit)
                        }
                        className="w-full rounded-xl border border-slate-300 px-2 py-2 text-sm bg-white"
                      >
                        <option value="day">/ day</option>
                        <option value="hour">/ hour</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Exp (yrs)
                      </label>
                      <input
                        type="number"
                        value={editExp}
                        onChange={(e) => setEditExp(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Hours Start
                      </label>
                      <input
                        type="time"
                        value={editStart}
                        onChange={(e) => setEditStart(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-2 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Hours End
                      </label>
                      <input
                        type="time"
                        value={editEnd}
                        onChange={(e) => setEditEnd(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-2 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Skills (comma separated)
                    </label>
                    <input
                      type="text"
                      value={editSkills}
                      onChange={(e) => setEditSkills(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Bio / Experience Summary
                    </label>
                    <textarea
                      rows={2}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="flex-1 rounded-xl border border-slate-300 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 rounded-xl bg-blue-900 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Expected Wage</span>
                    <span className="font-bold text-blue-950">
                      ₹{currentWorker.wageAmount} / {currentWorker.wageUnit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Working Hours</span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {currentWorker.workingHoursStart} –{" "}
                      {currentWorker.workingHoursEnd}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Rating</span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {currentWorker.ratingAvg.toFixed(1)} (
                      {currentWorker.reviewCount} reviews)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-1.5">Skills</span>
                    <div className="flex flex-wrap gap-1.5">
                      {currentWorker.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-2">
                    <Link
                      href={`/workers/${currentWorker.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:underline"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Preview How Customers See Your Public Profile →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
