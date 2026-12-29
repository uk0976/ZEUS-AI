"use client";

import React from "react";
import { FileText, FolderKanban, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MOCK_KNOWLEDGE_SPACES } from "@/data/mockConversations";

export default function KnowledgeSpacesPage() {
  return (
    <AppShell title="Knowledge Spaces">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                Knowledge Spaces
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Organize private documents for grounded RAG retrieval (connects
                to pgvector in Stage 6).
              </p>
            </div>
            <button
              type="button"
              disabled
              title="Space creation connects in Stage 6"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white opacity-60 cursor-not-allowed"
            >
              <Plus className="h-4 w-4" />
              New Space (Stage 6)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {MOCK_KNOWLEDGE_SPACES.map((space) => (
              <div
                key={space.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent)]">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {space.name}
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {space.updatedAt}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {space.description}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-1">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{space.documentCount} documents (placeholder)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
