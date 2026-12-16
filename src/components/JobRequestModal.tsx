"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, LocateFixed, MapPin, Send, X } from "lucide-react";
import type { WorkerProfile } from "@/types";
import { useKaamNear } from "@/context/KaamNearContext";
import { HYDERABAD_AREAS } from "@/data/locations";
import { detectCurrentPersonLocation } from "@/lib/geolocation";

interface JobRequestModalProps {
  worker: WorkerProfile | null;
  onClose: () => void;
}

export function JobRequestModal({ worker, onClose }: JobRequestModalProps) {
  const {
    currentUser,
    activeLocation,
    submitJobRequest,
    loginDemoCustomer,
  } = useKaamNear();

  const [today, setToday] = useState("2026-12-16");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [jobLocation, setJobLocation] = useState(
    activeLocation || "Bhanugudi Junction"
  );
  const [preferredDate, setPreferredDate] = useState("2026-12-16");

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      const current = new Date().toISOString().split("T")[0];
      setToday(current);
      setPreferredDate(current);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  const [preferredTime, setPreferredTime] = useState("10:00");
  const [estimatedBudget, setEstimatedBudget] = useState(
    worker ? String(worker.wageAmount) : ""
  );
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!worker) return null;

  const isCustomer = currentUser?.role === "customer";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim() || !description.trim() || !jobLocation.trim()) {
      setError("Please describe the work and enter the job location.");
      return;
    }

    setSubmitting(true);
    const res = await submitJobRequest({
      workerId: worker.id,
      title,
      description,
      jobLocation,
      preferredDate,
      preferredTime,
      estimatedBudget: estimatedBudget ? Number(estimatedBudget) : worker.wageAmount,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || "Could not submit job request.");
      return;
    }

    setSubmittedId(res.request?.id ?? "sent");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Send Job Request
            </h2>
            <p className="text-sm text-slate-500">
              To <span className="font-semibold text-blue-900">{worker.fullName}</span> ({worker.profession})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {submittedId ? (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Job Request Sent!
              </h3>
              <p className="text-sm text-slate-600">
                Your request has been sent to{" "}
                <span className="font-semibold">{worker.fullName}</span> with
                status <span className="font-semibold text-orange-600">Pending</span>.
                You can track acceptance updates in your Customer Dashboard.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  href="/dashboard/customer"
                  onClick={onClose}
                  className="flex-1 rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 text-center"
                >
                  View in Customer Dashboard
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : !isCustomer ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
                <p className="font-semibold">Customer account required</p>
                <p className="mt-1 text-blue-800">
                  {currentUser?.role === "worker"
                    ? "You are currently logged in as a Worker. Please log in with a Customer account to hire workers."
                    : "Sign in as a Customer to send job requests and track worker responses."}
                </p>
              </div>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    await loginDemoCustomer();
                  }}
                  className="w-full rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Quick Demo: Sign in as Demo Customer
                </button>
                <div className="flex gap-2.5">
                  <Link
                    href="/login/customer"
                    onClick={onClose}
                    className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Customer Login
                  </Link>
                  <Link
                    href="/register/customer"
                    onClick={onClose}
                    className="flex-1 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-center text-sm font-semibold text-blue-900 hover:bg-blue-100"
                  >
                    Register Customer
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Short Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`e.g. ${worker.skills[0] || worker.profession} needed`}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Describe the Work Required *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share clear details so the worker knows what tools to bring..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Job Location (Area / Landmark) *
                </label>
                <div className="relative flex items-center">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    list="hyderabad-areas-list"
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="e.g. Bhanugudi Junction, Kakinada"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-24 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                  <button
                    type="button"
                    disabled={locating}
                    onClick={async () => {
                      setLocating(true);
                      const res = await detectCurrentPersonLocation();
                      setLocating(false);
                      if (res.ok && res.location) {
                        setJobLocation(res.location.label);
                      } else if (res.error) {
                        setError(res.error);
                      }
                    }}
                    className="absolute right-1.5 inline-flex items-center gap-1 rounded-lg bg-blue-100 px-2.5 py-1.5 text-xs font-bold text-blue-900 hover:bg-blue-200 cursor-pointer disabled:opacity-60"
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    {locating ? "..." : "Use GPS"}
                  </button>
                  <datalist id="hyderabad-areas-list">
                    {HYDERABAD_AREAS.map((area) => (
                      <option key={area.name} value={area.name} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Preferred Date *
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      required
                      min={today}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Preferred Time *
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="time"
                      required
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Expected Offer / Budget (₹ per {worker.wageUnit})
                </label>
                <input
                  type="number"
                  min={100}
                  value={estimatedBudget}
                  onChange={(e) => setEstimatedBudget(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Worker&apos;s standard rate: ₹{worker.wageAmount} / {worker.wageUnit}
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Sending..." : "Submit Job Request"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
