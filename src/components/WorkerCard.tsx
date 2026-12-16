"use client";

import React from "react";
import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  IndianRupee,
  MapPin,
  MessageSquare,
  Send,
  Star,
} from "lucide-react";
import type { WorkerProfile } from "@/types";
import { AvailabilityBadge } from "@/components/StatusBadge";
import { useKaamNear } from "@/context/KaamNearContext";

interface WorkerCardProps {
  worker: WorkerProfile;
  distanceKm?: number;
  onContact?: (worker: WorkerProfile) => void;
  onRequestJob?: (worker: WorkerProfile) => void;
}

export function WorkerCard({
  worker,
  distanceKm,
  onContact,
  onRequestJob,
}: WorkerCardProps) {
  const { currentCustomer, toggleSaveWorker } = useKaamNear();
  const isSaved = currentCustomer?.savedWorkerIds.includes(worker.id) ?? false;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all">
      <div>
        {/* Top Row: Avatar, Name, Badges */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <img
              src={worker.photoUrl}
              alt={worker.fullName}
              className="h-16 w-16 rounded-2xl object-cover border border-slate-200 bg-slate-100 shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900 leading-tight">
                  {worker.fullName}
                </h3>
                {worker.isDemo && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 border border-slate-200">
                    Demo Data
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-blue-800 mt-0.5">
                {worker.profession}
              </p>
              <div className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="font-bold text-slate-900">
                  {worker.ratingAvg.toFixed(1)}
                </span>
                <span>({worker.reviewCount} reviews)</span>
              </div>
            </div>
          </div>

          {currentCustomer && (
            <button
              type="button"
              onClick={() => toggleSaveWorker(worker.id)}
              title={isSaved ? "Remove from saved workers" : "Save worker"}
              className={`rounded-xl p-2 border transition-colors cursor-pointer ${
                isSaved
                  ? "bg-blue-50 border-blue-200 text-blue-900"
                  : "border-slate-200 text-slate-400 hover:text-blue-800 hover:bg-slate-50"
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? "fill-blue-900" : ""}`}
              />
            </button>
          )}
        </div>

        {/* Status & Wage row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <AvailabilityBadge isAvailable={worker.isAvailable} />
          <div className="inline-flex items-center gap-0.5 rounded-xl bg-blue-50 px-3 py-1 text-sm font-bold text-blue-950 border border-blue-100">
            <IndianRupee className="h-3.5 w-3.5" />
            <span>{worker.wageAmount}</span>
            <span className="text-xs font-medium text-blue-700">
              /{worker.wageUnit}
            </span>
          </div>
        </div>

        {/* Meta Info: Experience & Location */}
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-700 shrink-0" />
            <span>
              <span className="font-medium text-slate-800">
                {worker.serviceArea}, {worker.city}
              </span>
              {typeof distanceKm === "number" && (
                <span className="ml-1.5 text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                  {distanceKm} km away
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-slate-500 shrink-0" />
            <span>{worker.experienceYears} years experience</span>
          </div>
        </div>

        {/* Skills chips */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {worker.skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 gap-2">
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/workers/${worker.id}`}
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            View Profile
          </Link>
          <button
            type="button"
            onClick={() => onContact?.(worker)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-900/20 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Contact Worker
          </button>
        </div>
        <button
          type="button"
          onClick={() => onRequestJob?.(worker)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer shadow-xs"
        >
          <Send className="h-4 w-4" />
          Send Job Request
        </button>
      </div>
    </div>
  );
}
