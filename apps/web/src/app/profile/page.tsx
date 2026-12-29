"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function ProfilePage() {
  return (
    <AppShell title="Profile">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Guest Preview User
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Not signed in · Supabase Auth connects in Stage 3
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
              <span>Account Isolation & Security</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              In Stage 3, signing in creates an authenticated session verified
              by FastAPI with PostgreSQL Row-Level Security (RLS) isolating your
              chats, documents, and memories.
            </p>
            <div className="pt-2 flex gap-3">
              <Link
                href="/login"
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors"
              >
                Go to Sign in
              </Link>
              <Link
                href="/settings"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors"
              >
                Open Settings
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
