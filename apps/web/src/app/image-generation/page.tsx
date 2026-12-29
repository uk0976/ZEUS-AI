"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function ImageGenerationPage() {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [notice, setNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(true);
  };

  return (
    <AppShell title="Image Generation">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Image Generation
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Text-to-image studio and private asset gallery (connects to an
              image provider in Stage 9).
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 space-y-4"
          >
            <div>
              <label
                htmlFor="img-prompt"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Image Prompt
              </label>
              <textarea
                id="img-prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the image you want ZEUS to generate..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-muted)]">Aspect:</span>
                {["1:1", "16:9", "9:16"].map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      aspectRatio === ratio
                        ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent-hover)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={!prompt.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generate (Stage 9)
              </button>
            </div>

            {notice && (
              <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] p-3 text-xs text-[var(--text-primary)]">
                Image generation provider integration is scheduled for Stage 9.
              </div>
            )}
          </form>

          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-10 text-center">
            <ImageIcon className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
              No generated images yet
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Generated assets will appear here in your private gallery.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
