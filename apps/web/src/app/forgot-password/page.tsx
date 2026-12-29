"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { ZeusLogo } from "@/components/brand/ZeusLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNotice(true);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4 sm:px-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign in
        </Link>
        <ThemeToggle compact />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <ZeusLogo size={36} showWordmark={false} />
            <h1 className="mt-3 text-xl font-semibold">Reset your password</h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Enter your email to receive a password reset link (Stage 3).
            </p>
          </div>

          {submittedNotice && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] p-3 text-xs text-[var(--text-primary)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
              <span>
                Password reset emails will be sent via Supabase Auth once Stage 3
                is connected.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              Send Reset Link (Stage 3)
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
