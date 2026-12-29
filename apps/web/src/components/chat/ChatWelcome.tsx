"use client";

import React from "react";
import { ZeusLogo } from "@/components/brand/ZeusLogo";

export function ChatWelcome() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-10">
      <ZeusLogo size={48} showWordmark={false} />
      <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
        ZEUS <span className="text-[var(--accent)]">AI</span>
      </h2>
    </div>
  );
}
