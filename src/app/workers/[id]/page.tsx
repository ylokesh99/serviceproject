"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  IndianRupee,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";
import { AvailabilityBadge } from "@/components/StatusBadge";
import { JobRequestModal } from "@/components/JobRequestModal";
import { ContactWorkerModal } from "@/components/ContactWorkerModal";
import { calculateDistanceKm } from "@/data/locations";

function WorkerProfileInner({ id }: { id: string }) {
  const {
    workers,
    reviews,
    activeCoords,
    currentUser,
    currentCustomer,
    toggleSaveWorker,
    recordRecentlyViewedWorker,
    submitReview,
  } = useKaamNear();

  const worker = workers.find((w) => w.id === id);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");

  useEffect(() => {
    if (worker && currentCustomer) {
      recordRecentlyViewedWorker(worker.id);
    }
  }, [worker, currentCustomer, recordRecentlyViewedWorker]);

  if (!worker) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Worker Profile Not Found
        </h1>
        <p className="text-sm text-slate-600">
          This worker profile does not exist or may have been removed.
        </p>
        <Link
          href="/workers"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Find Workers
        </Link>
      </div>
    );
  }

  const workerReviews = reviews.filter((r) => r.workerId === worker.id);
  const distanceKm = calculateDistanceKm(
    activeCoords.latitude,
    activeCoords.longitude,
    worker.latitude,
    worker.longitude
  );
  const isSaved = currentCustomer?.savedWorkerIds.includes(worker.id) ?? false;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    const res = await submitReview({
      workerId: worker.id,
      rating: reviewRating,
      comment: reviewComment,
    });
    if (res.ok) {
      setReviewComment("");
      setReviewMsg("Thank you! Your review has been published.");
    } else {
      setReviewMsg(res.error || "Could not post review.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          href="/workers"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-900 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Available Workers
        </Link>

        {/* Main Profile Header Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <img
                src={worker.photoUrl}
                alt={worker.fullName}
                className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl object-cover border border-slate-200 bg-slate-100 shrink-0"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {worker.fullName}
                  </h1>
                  {worker.isDemo && (
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-slate-600 border border-slate-200">
                      Demo Profile
                    </span>
                  )}
                  <AvailabilityBadge isAvailable={worker.isAvailable} />
                </div>

                <p className="mt-1 text-lg font-bold text-blue-800">
                  {worker.profession}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {worker.ratingAvg.toFixed(1)} ({worker.reviewCount} reviews)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4 text-slate-500" />
                    {worker.experienceYears} years experience
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    {worker.completedJobsCount} jobs completed
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <MapPin className="h-4 w-4 text-blue-700" />
                    Service Area: {worker.serviceArea}, {worker.city} (
                    {distanceKm} km from {activeCoords.label})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-500" />
                    Working Hours: {worker.workingHoursStart} –{" "}
                    {worker.workingHoursEnd}
                  </span>
                </div>
              </div>
            </div>

            {/* Price & Primary CTAs */}
            <div className="w-full md:w-72 rounded-2xl border border-blue-100 bg-blue-50/60 p-5 space-y-3 shrink-0">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Expected Charge
                </span>
                <div className="flex items-center text-2xl font-extrabold text-blue-950">
                  <IndianRupee className="h-5 w-5" />
                  <span>{worker.wageAmount}</span>
                  <span className="text-sm font-semibold text-blue-800 ml-1">
                    / {worker.wageUnit}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRequestModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer shadow-xs"
              >
                <Send className="h-4 w-4" />
                Request a Worker
              </button>

              <button
                type="button"
                onClick={() => setShowContactModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-blue-900/20 bg-white px-4 py-2.5 text-sm font-bold text-blue-900 hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                Contact Through KaamNear
              </button>

              {currentCustomer && (
                <button
                  type="button"
                  onClick={() => toggleSaveWorker(worker.id)}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    isSaved
                      ? "border-blue-300 bg-blue-100 text-blue-950"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${isSaved ? "fill-blue-950" : ""}`}
                  />
                  {isSaved ? "Saved in Your List" : "Save Worker"}
                </button>
              )}
            </div>
          </div>

          {/* Privacy Guarantee Banner */}
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-blue-800 shrink-0 mt-0.5" />
            <span>
              <strong>Privacy Protected:</strong> Personal mobile numbers and
              exact residential addresses are never shown publicly on KaamNear.
              Use <strong>Contact Through KaamNear</strong> or{" "}
              <strong>Request a Worker</strong> to coordinate directly.
            </span>
          </div>
        </div>

        {/* Details Grid: About, Skills, Languages, Schedule */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">About</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {worker.bio}
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Skills & Services
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {worker.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-900"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Languages Spoken
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Globe className="h-4 w-4 text-slate-500" />
                {worker.languages.map((lang) => (
                  <span
                    key={lang}
                    className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Upcoming Availability */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-800" />
              <h2 className="text-lg font-bold text-slate-900">
                Availability Schedule
              </h2>
            </div>

            {worker.availabilitySchedule.length === 0 ? (
              <p className="text-sm text-slate-500">
                Standard hours: {worker.workingHoursStart} –{" "}
                {worker.workingHoursEnd}
              </p>
            ) : (
              <div className="space-y-2.5">
                {worker.availabilitySchedule.map((slot) => (
                  <div
                    key={slot.date}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{slot.date}</p>
                      <p className="text-slate-500">
                        {slot.startTime} – {slot.endTime}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 font-bold ${
                        slot.isAvailable
                          ? "bg-green-100 text-green-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {slot.isAvailable ? "Available" : "Off"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Customer Reviews & Ratings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Customer Reviews & Ratings
              </h2>
              <p className="text-sm text-slate-500">
                Average {worker.ratingAvg.toFixed(1)} out of 5 across{" "}
                {worker.reviewCount} reviews
              </p>
            </div>
          </div>

          {currentUser?.role === "customer" && (
            <form
              onSubmit={handleReviewSubmit}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
            >
              <p className="text-sm font-bold text-slate-900">
                Leave a Review for {worker.fullName}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  Rating:
                </span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= reviewRating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with punctuality, work quality, and pricing..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-green-700">
                  {reviewMsg}
                </span>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Post Review
                </button>
              </div>
            </form>
          )}

          {workerReviews.length === 0 ? (
            <p className="text-sm text-slate-500">
              No written reviews yet. Be the first customer to review{" "}
              {worker.fullName}.
            </p>
          ) : (
            <div className="space-y-4">
              {workerReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {rev.customerName}
                    </span>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <JobRequestModal
        worker={showRequestModal ? worker : null}
        onClose={() => setShowRequestModal(false)}
      />
      <ContactWorkerModal
        worker={showContactModal ? worker : null}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}

export default function WorkerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
          Loading worker profile...
        </div>
      }
    >
      <WorkerProfileResolver params={params} />
    </Suspense>
  );
}

function WorkerProfileResolver({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <WorkerProfileInner id={id} />;
}
