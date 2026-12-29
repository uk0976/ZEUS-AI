"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, FolderKanban, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { zeusApi, type ApiKnowledgeSpace } from "@/lib/api/client";

export default function KnowledgeSpacesPage() {
  const { accessToken } = useAuth();
  const [spaces, setSpaces] = useState<ApiKnowledgeSpace[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      setSpaces([]);
      return;
    }
    let active = true;
    setLoading(true);
    zeusApi
      .listKnowledgeSpaces(accessToken)
      .then((rows) => {
        if (!active) return;
        setSpaces(rows);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load knowledge spaces."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !name.trim()) return;
    setCreating(true);
    setErrorMsg(null);
    try {
      const created = await zeusApi.createKnowledgeSpace(accessToken, {
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setSpaces((prev) => [created, ...prev]);
      setName("");
      setDescription("");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to create knowledge space."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!accessToken) return;
    setErrorMsg(null);
    try {
      await zeusApi.deleteKnowledgeSpace(accessToken, id);
      setSpaces((prev) => prev.filter((s) => s.id !== id));
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete knowledge space."
      );
    }
  };

  return (
    <AppShell title="Knowledge Spaces">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Knowledge Spaces
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Organize private spaces for your documents and conversations.
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-subtle)] p-3.5 text-xs text-[var(--danger)]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {accessToken ? (
            <>
              <form
                onSubmit={handleCreate}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 space-y-3"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Space name"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description (optional)"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creating || !name.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {creating ? "Creating..." : "Create Space"}
                </button>
              </form>

              {loading ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Loading knowledge spaces...
                </p>
              ) : spaces.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--text-muted)]">
                  No knowledge spaces yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {spaces.map((space) => (
                    <div
                      key={space.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 space-y-2.5"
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
                              {new Date(space.updated_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(space.id)}
                          aria-label={`Delete ${space.name}`}
                          className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {space.description && (
                        <p className="text-xs text-[var(--text-secondary)]">
                          {space.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--text-muted)]">
              Sign in to create and manage your private knowledge spaces.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
