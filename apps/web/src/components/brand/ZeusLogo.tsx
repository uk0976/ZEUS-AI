import React from "react";

interface ZeusLogoProps {
  size?: number;
  showWordmark?: boolean;
  collapsed?: boolean;
}

export function ZeusLogo({
  size = 28,
  showWordmark = true,
  collapsed = false,
}: ZeusLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="flex items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-sm shrink-0"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg
          width={Math.round(size * 0.6)}
          height={Math.round(size * 0.6)}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M13.5 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13.5 2Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {showWordmark && !collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-wider text-[var(--text-primary)]">
            ZEUS <span className="text-[var(--accent)]">AI</span>
          </span>
        </div>
      )}
    </div>
  );
}
