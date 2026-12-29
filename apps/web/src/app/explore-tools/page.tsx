"use client";

import React from "react";
import { ShieldAlert, Wrench } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EXPLORE_TOOLS } from "@/data/mockConversations";

export default function ExploreToolsPage() {
  return (
    <AppShell title="Explore Tools">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Explore Tools
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Typed tools and sandboxed agentic capabilities planned for Stage
              6 and Stage 10.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {EXPLORE_TOOLS.map((tool) => (
              <div
                key={tool.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent)]">
                      <Wrench className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {tool.name}
                      </h3>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {tool.stageAvailable}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                    Planned
                  </span>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {tool.description}
                </p>

                {tool.requiresConfirmation && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--warning)]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Requires explicit user confirmation</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
