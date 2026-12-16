import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-white">
                <MapPin className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold text-white">
                Kaam<span className="text-blue-400">Near</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Hyperlocal blue-collar worker availability marketplace. Connect
              directly with skilled local workers who are on duty right now.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-slate-300 border border-slate-800">
              <ShieldCheck className="h-4 w-4 text-green-400" />
              Privacy-First Platform Contact
            </div>
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/workers" className="hover:text-white transition-colors">
                  Find Available Workers
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-white transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Portals */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/login/customer"
                  className="hover:text-white transition-colors"
                >
                  Customer Login
                </Link>
              </li>
              <li>
                <Link
                  href="/register/customer"
                  className="hover:text-white transition-colors"
                >
                  Customer Registration
                </Link>
              </li>
              <li>
                <Link
                  href="/login/worker"
                  className="hover:text-white transition-colors"
                >
                  Blue-Collar Worker Login
                </Link>
              </li>
              <li>
                <Link
                  href="/register/worker"
                  className="hover:text-white transition-colors"
                >
                  Register as a Worker
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Contact & Coverage
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 text-blue-400 shrink-0" />
                <span>Kakinada &amp; Hyderabad Hubs, Andhra Pradesh &amp; Telangana</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-400 shrink-0" />
                <span>+91 40 2311 4400 (Support)</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-400 shrink-0" />
                <span>support@kaamnear.in</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © 2026 KaamNear Marketplace. Prototype MVP with
            demonstration profiles in Kakinada &amp; Hyderabad.
          </p>
          <p>Built for simple, accessible local hiring.</p>
        </div>
      </div>
    </footer>
  );
}
