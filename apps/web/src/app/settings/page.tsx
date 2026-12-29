"use client";

import React, { useState } from "react";
import {
  Brain,
  Cpu,
  Database,
  Palette,
  Settings as SettingsIcon,
  Shield,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/components/providers/ThemeProvider";
import { MOCK_MEMORIES } from "@/data/mockConversations";
import { DEV_MODEL_OPTIONS } from "@/lib/models";
import type { MemoryItem } from "@/types/zeus";

type SettingsTab =
  | "general"
  | "appearance"
  | "models"
  | "memory"
  | "privacy"
  | "data";

const TABS: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "models", label: "AI Models", icon: Cpu },
  { id: "memory", label: "Memory", icon: Brain },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "data", label: "Data Management", icon: Database },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [memories, setMemories] = useState<MemoryItem[]>(MOCK_MEMORIES);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [defaultModel, setDefaultModel] = useState(DEV_MODEL_OPTIONS[0].id);

  const toggleMemoryItem = (id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m))
    );
  };

  const deleteMemoryItem = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <AppShell title="Settings">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Settings
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Configure appearance, provider preferences, memory, and privacy
              controls. Backend persistence connects in Stages 3–5.
            </p>
          </div>

          <div className="flex flex-col gap-6 md:flex-row">
            {/* Section Navigation */}
            <nav
              aria-label="Settings sections"
              className="flex md:w-56 shrink-0 flex-row md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0"
            >
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      isActive
                        ? "bg-[var(--accent-subtle)] text-[var(--text-primary)] border border-[var(--accent-border)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? "text-[var(--accent)]"
                          : "text-[var(--text-muted)]"
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Section Content */}
            <div className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 sm:p-6">
              {activeTab === "general" && (
                <div className="space-y-4">
                  <h3 className="text-base font-semibold">General</h3>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 text-xs text-[var(--text-secondary)] space-y-2">
                    <p className="font-medium text-[var(--text-primary)]">
                      Workspace Mode: Stage 2 Frontend Preview
                    </p>
                    <p className="text-[var(--text-muted)]">
                      Language, voice preferences, and default workspace
                      behaviors will sync to your profile in Stage 3.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "appearance" && (
                <div className="space-y-4">
                  <h3 className="text-base font-semibold">Appearance</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Theme preference is saved locally in your browser.
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(["dark", "light"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTheme(mode)}
                        className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                          theme === mode
                            ? "border-[var(--accent)] bg-[var(--accent-subtle)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:bg-[var(--bg-hover)]"
                        }`}
                      >
                        <p className="text-sm font-medium capitalize text-[var(--text-primary)]">
                          {mode} Theme
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {mode === "dark"
                            ? "Obsidian & charcoal surfaces with electric blue accents."
                            : "High-contrast light surface for bright environments."}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "models" && (
                <div className="space-y-4">
                  <h3 className="text-base font-semibold">AI Models</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    ZEUS uses a provider-independent adapter layer (Google
                    Gemini primary, Groq optional secondary, plus local/OpenAI
                    compatible).
                  </p>
                  <div className="space-y-2">
                    {DEV_MODEL_OPTIONS.map((model) => (
                      <label
                        key={model.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                          defaultModel === model.id
                            ? "border-[var(--accent)] bg-[var(--accent-subtle)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="default-model"
                          checked={defaultModel === model.id}
                          onChange={() => setDefaultModel(model.id)}
                          className="mt-1 accent-[var(--accent)]"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            {model.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {model.providerLabel} · {model.description}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "memory" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold">
                        Long-Term Memory
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        User-approved preferences and facts (persists in Stage 5).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMemoryEnabled((prev) => !prev)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        memoryEnabled
                          ? "border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-hover)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)]"
                      }`}
                    >
                      {memoryEnabled ? "Enabled (Preview)" : "Disabled"}
                    </button>
                  </div>

                  {memories.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                      No saved memories.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {memories.map((mem) => (
                        <li
                          key={mem.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5"
                        >
                          <div className="space-y-1">
                            <p className="text-xs text-[var(--text-primary)]">
                              {mem.content}
                            </p>
                            <span className="inline-block rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] uppercase text-[var(--text-muted)]">
                              {mem.category}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleMemoryItem(mem.id)}
                              className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                            >
                              {mem.isActive ? "Active" : "Paused"}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMemoryItem(mem.id)}
                              aria-label="Delete memory"
                              className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "privacy" && (
                <div className="space-y-4">
                  <h3 className="text-base font-semibold">Privacy & Data Policy</h3>
                  <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                      <p className="font-semibold text-[var(--text-primary)]">
                        External AI Processing
                      </p>
                      <p className="mt-1 text-[var(--text-muted)]">
                        Content is sent to Google Gemini or Groq only when you
                        explicitly invoke an AI feature. ZEUS never uses your
                        data to train models.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                      <p className="font-semibold text-[var(--text-primary)]">
                        User-Controlled Retention
                      </p>
                      <p className="mt-1 text-[var(--text-muted)]">
                        Your conversations, files, and embeddings stay isolated
                        to your account until you delete them.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "data" && (
                <div className="space-y-4">
                  <h3 className="text-base font-semibold">Data Management</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Export and account deletion endpoints connect in Stage 3–5.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] opacity-60 cursor-not-allowed"
                    >
                      Export My Data (Stage 3+)
                    </button>
                    <button
                      type="button"
                      disabled
                      className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-subtle)] px-4 py-2 text-xs font-medium text-[var(--danger)] opacity-60 cursor-not-allowed"
                    >
                      Delete Account (Stage 3+)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
