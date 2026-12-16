import React from "react";
import Link from "next/link";
import {
  Briefcase,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

export default function AboutPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 bg-gradient-to-b from-blue-50 to-white py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3.5 py-1 text-xs font-bold text-blue-900">
            <MapPin className="h-3.5 w-3.5" />
            Built for Local Neighbourhoods
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold text-blue-950">
            About KaamNear
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            KaamNear bridges the everyday gap between households needing urgent
            skilled help and local blue-collar workers looking for steady work
            near home.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 p-6">
            <CheckCircle2 className="h-8 w-8 text-green-600 mb-3" />
            <h2 className="text-lg font-bold text-slate-900">
              One-Click Duty Toggle
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Workers don&apos;t need complicated schedules. One tap marks them ON
              DUTY so nearby customers see them immediately, and one tap turns
              availability off.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <ShieldCheck className="h-8 w-8 text-blue-800 mb-3" />
            <h2 className="text-lg font-bold text-slate-900">
              Role-Separated & Private
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Customer and Worker portals are strictly separated. Worker phone
              numbers and exact home addresses are never exposed publicly.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <MapPin className="h-8 w-8 text-orange-600 mb-3" />
            <h2 className="text-lg font-bold text-slate-900">
              Hyperlocal Discovery
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Filter by distance radius (1 km to 20 km), trade, wage range, and
              map location across Hyderabad localities.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-xl font-bold text-blue-950">
              Ready to try KaamNear?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Explore available workers in Hyderabad or test the worker duty
              toggle with our instant demo accounts.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/workers"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              <UserCheck className="h-4 w-4" />
              Find Workers
            </Link>
            <Link
              href="/login/worker"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <Briefcase className="h-4 w-4" />
              Worker Portal
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
