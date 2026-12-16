"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  UserCheck,
  X,
} from "lucide-react";
import { useKaamNear } from "@/context/KaamNearContext";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, currentWorker, activeLocation, logout } = useKaamNear();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/workers", label: "Find Workers" },
    { href: "/#how-it-works", label: "How It Works" },
    { href: "/about", label: "About Us" },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-900 text-white shadow-sm group-hover:bg-blue-800 transition-colors">
            <MapPin className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="text-xl font-extrabold tracking-tight text-blue-950">
              Kaam<span className="text-blue-700">Near</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Local Skilled Workers
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : link.href.startsWith("/#")
                ? false
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-900"
                    : "text-slate-700 hover:bg-slate-100 hover:text-blue-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth / Role Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {!currentUser ? (
            <>
              <Link
                href="/login/customer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-900/20 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-100 transition-colors"
              >
                <UserCheck className="h-4 w-4" />
                Customer Login
              </Link>
              <Link
                href="/login/worker"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 transition-colors"
              >
                <Briefcase className="h-4 w-4" />
                Worker Login
              </Link>
            </>
          ) : currentUser.role === "customer" ? (
            <>
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-blue-700" />
                {activeLocation}
              </span>
              <Link
                href="/dashboard/customer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
              >
                <LayoutDashboard className="h-4 w-4" />
                Customer Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              {currentWorker && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border ${
                    currentWorker.isAvailable
                      ? "bg-green-100 text-green-800 border-green-300"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      currentWorker.isAvailable ? "bg-green-600" : "bg-slate-400"
                    }`}
                  />
                  {currentWorker.isAvailable ? "ON DUTY" : "OFF DUTY"}
                </span>
              )}
              <Link
                href="/dashboard/worker"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
              >
                <LayoutDashboard className="h-4 w-4" />
                Worker Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="md:hidden inline-flex items-center justify-center rounded-xl border border-slate-200 p-2.5 text-slate-700 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-3 text-base font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-3 space-y-2">
            {!currentUser ? (
              <>
                <Link
                  href="/login/customer"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-900/20 bg-blue-50 px-4 py-3 text-base font-semibold text-blue-900"
                >
                  <UserCheck className="h-5 w-5" />
                  Customer Login
                </Link>
                <Link
                  href="/login/worker"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-base font-semibold text-white"
                >
                  <Briefcase className="h-5 w-5" />
                  Worker Login
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={
                    currentUser.role === "worker"
                      ? "/dashboard/worker"
                      : "/dashboard/customer"
                  }
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-base font-semibold text-white"
                >
                  <LayoutDashboard className="h-5 w-5" />
                  {currentUser.role === "worker"
                    ? "Worker Dashboard"
                    : "Customer Dashboard"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-base font-semibold text-slate-700"
                >
                  <LogOut className="h-5 w-5" />
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
