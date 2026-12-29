"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, LogOut, ShieldCheck, User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { zeusApi, type ApiProfile } from "@/lib/api/client";

export default function ProfilePage() {
  const { user, accessToken, isLoading, signOut } = useAuth();
  const [profile, setProfile] = useState<ApiProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) {
      setProfile(null);
      return;
    }
    let active = true;
    zeusApi
      .getMyProfile(accessToken)
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setDisplayName(data.display_name ?? "");
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load profile."
        );
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setSaving(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const updated = await zeusApi.updateMyProfile(accessToken, {
        display_name: displayName,
      });
      setProfile(updated);
      setSavedMsg("Profile updated.");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Profile">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {isLoading
                    ? "Loading..."
                    : profile?.display_name || user?.email || "Not signed in"}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {user
                    ? `${user.email} · Role: ${profile?.role ?? "user"}`
                    : "Sign in to sync conversations and profile"}
                </p>
              </div>
            </div>

            {user && (
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-subtle)] p-3.5 text-xs text-[var(--danger)]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {user ? (
            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 space-y-4"
            >
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Profile Details
              </h3>
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Display name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your display name"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              {savedMsg && (
                <p className="text-xs text-[var(--success)]">{savedMsg}</p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                <span>Account Isolation & Security</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Sign in with Supabase Auth to persist conversations, profile
                settings, and private knowledge spaces with PostgreSQL Row Level
                Security.
              </p>
              <div className="pt-2 flex gap-3">
                <Link
                  href="/login"
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  Create account
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
