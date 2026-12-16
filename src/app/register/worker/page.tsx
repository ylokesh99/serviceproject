"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Camera,
  IndianRupee,
  LocateFixed,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";
import { WORKER_CATEGORIES } from "@/data/categories";
import { HYDERABAD_AREAS } from "@/data/locations";
import {
  detectCurrentPersonLocation,
  resolveTypedLocation,
} from "@/lib/geolocation";
import { createWorkerAvatarDataUri } from "@/lib/avatar";
import type { WageUnit, WorkerCategory } from "@/types";

const AVAILABLE_LANGUAGES = [
  "Telugu",
  "Hindi",
  "English",
  "Urdu",
  "Tamil",
  "Marathi",
  "Kannada",
];

export default function WorkerRegisterPage() {
  const router = useRouter();
  const { registerWorker } = useKaamNear();

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [profession, setProfession] = useState<WorkerCategory>("Electricians");
  const [skillsText, setSkillsText] = useState("");
  const [experienceYears, setExperienceYears] = useState("3");
  const [serviceArea, setServiceArea] = useState("Bhanugudi Junction");
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [wageAmount, setWageAmount] = useState("800");
  const [wageUnit, setWageUnit] = useState<WageUnit>("day");
  const [languages, setLanguages] = useState<string[]>(["Telugu", "Hindi"]);
  const [workingHoursStart, setWorkingHoursStart] = useState("08:00");
  const [workingHoursEnd, setWorkingHoursEnd] = useState("19:00");
  const [bio, setBio] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const previewAvatar =
    photoUrl ||
    createWorkerAvatarDataUri(
      fullName || "Worker",
      "#1d4ed8",
      "#16a34a",
      "#1e3a8a"
    );

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleLanguage = (lang: string) => {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  const handleDetectLocation = async () => {
    setError("");
    setLocating(true);
    const res = await detectCurrentPersonLocation();
    setLocating(false);
    if (!res.ok || !res.location) {
      setError(res.error || "Unable to detect your GPS location.");
      return;
    }
    setServiceArea(res.location.label);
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

    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setLoading(true);
    const resolved = coords ?? (await resolveTypedLocation(serviceArea));
    const res = await registerWorker({
      fullName,
      mobileNumber,
      email,
      password,
      photoUrl: photoUrl || previewAvatar,
      profession,
      skills: skills.length > 0 ? skills : [profession],
      experienceYears: Number(experienceYears) || 1,
      serviceArea,
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      wageAmount: Number(wageAmount) || 700,
      wageUnit,
      languages: languages.length > 0 ? languages : ["Telugu"],
      workingHoursStart,
      workingHoursEnd,
      bio,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Worker registration failed.");
      return;
    }

    router.push("/dashboard/worker");
  };

  return (
    <div className="min-h-[85vh] bg-slate-50 py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-700 text-white">
              <Briefcase className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-green-700">
                Blue-Collar Worker Portal
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Register as a Skilled Worker
              </h1>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Photo Preview & Upload */}
            <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <img
                src={previewAvatar}
                alt="Profile preview"
                className="h-20 w-20 rounded-2xl object-cover border border-slate-200 bg-white"
              />
              <div className="flex-1 text-center sm:text-left">
                <p className="text-sm font-bold text-slate-900">Profile Photo</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload a clear photo so customers can recognize you, or keep the generated avatar.
                </p>
                <label className="mt-2.5 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer">
                  <Camera className="h-4 w-4 text-blue-800" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Personal Credentials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    placeholder="e.g. Suresh Reddy"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Mobile Number * (kept private)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98490 00000"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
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
                    placeholder="suresh@example.com"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Password * (min 6 chars)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                  />
                </div>
              </div>
            </div>

            {/* Work & Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Profession / Type of Work *
                </label>
                <select
                  value={profession}
                  onChange={(e) =>
                    setProfession(e.target.value as WorkerCategory)
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                >
                  {WORKER_CATEGORIES.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Location / Service Area *
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      list="worker-reg-areas"
                      value={serviceArea}
                      onChange={(e) => {
                        setServiceArea(e.target.value);
                        setCoords(null);
                      }}
                      placeholder="Area, city or Use GPS"
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2.5 text-sm bg-white focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                    />
                    <datalist id="worker-reg-areas">
                      {HYDERABAD_AREAS.map((area) => (
                        <option key={area.name} value={area.name} />
                      ))}
                    </datalist>
                  </div>
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={locating}
                    className="inline-flex items-center gap-1 rounded-xl bg-green-100 px-3 py-2 text-xs font-bold text-green-900 hover:bg-green-200 shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    {locating ? "..." : "GPS"}
                  </button>
                </div>
                {coords && (
                  <p className="mt-1 text-[11px] font-semibold text-green-700">
                    Location set: {serviceArea}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Years of Experience *
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  required
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Expected Wage (₹) *
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="number"
                      min={100}
                      required
                      value={wageAmount}
                      onChange={(e) => setWageAmount(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                    />
                  </div>
                  <select
                    value={wageUnit}
                    onChange={(e) => setWageUnit(e.target.value as WageUnit)}
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold"
                  >
                    <option value="day">/ day</option>
                    <option value="hour">/ hour</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Skills (comma separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="e.g. House Wiring, MCB Repair, Fan Installation"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
              />
            </div>

            {/* Working Hours */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Preferred Start Time
                </label>
                <input
                  type="time"
                  value={workingHoursStart}
                  onChange={(e) => setWorkingHoursStart(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Preferred End Time
                </label>
                <input
                  type="time"
                  value={workingHoursEnd}
                  onChange={(e) => setWorkingHoursEnd(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Languages Spoken */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Languages Spoken
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_LANGUAGES.map((lang) => {
                  const selected = languages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                        selected
                          ? "bg-blue-900 text-white border-blue-900"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Short Intro / Experience Summary
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell customers about your tools, reliability, and work experience..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-6 py-3.5 text-base font-bold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer shadow-sm"
            >
              {loading
                ? "Creating Worker Profile..."
                : "Register & Open Worker Dashboard"}
              <ArrowRight className="h-5 w-5" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
            Already registered as a worker?{" "}
            <Link
              href="/login/worker"
              className="font-bold text-green-700 hover:underline"
            >
              Worker Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
