"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageSquare, ShieldCheck, X } from "lucide-react";
import type { WorkerProfile } from "@/types";
import { useKaamNear } from "@/context/KaamNearContext";

interface ContactWorkerModalProps {
  worker: WorkerProfile | null;
  onClose: () => void;
}

export function ContactWorkerModal({
  worker,
  onClose,
}: ContactWorkerModalProps) {
  const { currentUser, enquiries, sendEnquiry, loginDemoCustomer } =
    useKaamNear();
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  if (!worker) return null;

  const isCustomer = currentUser?.role === "customer";
  const thread = isCustomer
    ? enquiries.filter(
        (e) => e.workerId === worker.id && e.customerId === currentUser?.id
      )
    : [];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!message.trim()) return;
    const res = await sendEnquiry(worker.id, message);
    if (!res.ok) {
      setError(res.error || "Unable to send message.");
      return;
    }
    setMessage("");
    setSent(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Contact {worker.fullName}
            </h2>
            <p className="text-xs text-slate-500">
              Protected KaamNear platform messaging
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-blue-800 shrink-0 mt-0.5" />
            <span>
              To protect worker privacy, personal phone numbers and exact home
              addresses are hidden. Send an enquiry here and{" "}
              {worker.fullName} will receive it instantly on their dashboard.
            </span>
          </div>

          {!isCustomer ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                Sign in as a Customer to message {worker.fullName} directly on
                the platform.
              </p>
              <button
                type="button"
                onClick={() => loginDemoCustomer()}
                className="w-full rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                Quick Demo: Sign in as Demo Customer
              </button>
              <Link
                href="/login/customer"
                onClick={onClose}
                className="block w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Go to Customer Login
              </Link>
            </div>
          ) : (
            <>
              {thread.length > 0 && (
                <div className="max-h-44 overflow-y-auto space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {thread.map((item) => (
                    <div key={item.id} className="space-y-1.5 text-xs">
                      <div className="rounded-lg bg-blue-900 text-white px-3 py-2 ml-6">
                        <span className="font-semibold block opacity-80">You</span>
                        {item.message}
                      </div>
                      {item.reply && (
                        <div className="rounded-lg bg-white border border-slate-200 text-slate-800 px-3 py-2 mr-6">
                          <span className="font-semibold block text-blue-900">
                            {worker.fullName}
                          </span>
                          {item.reply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {sent && (
                <div className="flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 px-3.5 py-2.5 text-xs font-semibold text-green-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Enquiry sent! You can also submit a formal job request anytime.
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSend} className="space-y-3">
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Ask ${worker.fullName} about availability, tools, or job estimate...`}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4" />
                  Send Platform Message
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
