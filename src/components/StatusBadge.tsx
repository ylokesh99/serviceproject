import React from "react";
import type { JobRequestStatus } from "@/types";

export function AvailabilityBadge({ isAvailable }: { isAvailable: boolean }) {
  if (isAvailable) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800 border border-green-200">
        <span className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
        Available Now
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
      <span className="h-2 w-2 rounded-full bg-slate-400" />
      Not Available
    </span>
  );
}

export function JobStatusBadge({ status }: { status: JobRequestStatus }) {
  const styles: Record<JobRequestStatus, { label: string; classes: string }> = {
    pending: {
      label: "Pending",
      classes: "bg-orange-100 text-orange-800 border-orange-200",
    },
    accepted: {
      label: "Accepted",
      classes: "bg-blue-100 text-blue-800 border-blue-200",
    },
    completed: {
      label: "Completed",
      classes: "bg-green-100 text-green-800 border-green-200",
    },
    rejected: {
      label: "Rejected",
      classes: "bg-red-100 text-red-800 border-red-200",
    },
    cancelled: {
      label: "Cancelled",
      classes: "bg-slate-100 text-slate-600 border-slate-200",
    },
  };

  const current = styles[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${current.classes}`}
    >
      {current.label}
    </span>
  );
}
