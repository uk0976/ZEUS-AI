"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  FolderKanban,
  Image as ImageIcon,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Trash2,
  User,
  X,
} from "lucide-react";
import { ZeusLogo } from "@/components/brand/ZeusLogo";
import { useAuth } from "@/components/providers/AuthProvider";
import type { Conversation } from "@/types/zeus";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation?: (id: string) => void;
  onDeleteConversation?: (id: string) => void;
  onNewChat?: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_LINKS = [
  { href: "/knowledge-spaces", label: "Knowledge Spaces", icon: FolderKanban },
  { href: "/image-generation", label: "Image Generation", icon: ImageIcon },
  { href: "/explore-tools", label: "Explore Tools", icon: Compass },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.preview.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const sidebarContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)]">
        {/* Top Brand & Collapse */}
        <div className="flex h-14 items-center justify-between px-3 border-b border-[var(--border-subtle)]">
          <Link
            href="/"
            onClick={() => {
              if (isMobile) onCloseMobile();
            }}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg"
          >
            <ZeusLogo collapsed={isCollapsed} />
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation drawer"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* New Chat + Search */}
        <div className="p-3 space-y-2.5">
          {onNewChat && pathname === "/" ? (
            <button
              type="button"
              onClick={() => {
                onNewChat();
                if (isMobile) onCloseMobile();
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                isCollapsed ? "justify-center px-0" : ""
              }`}
              title="New Chat"
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>New Chat</span>}
            </button>
          ) : (
            <Link
              href="/"
              onClick={() => {
                if (isMobile) onCloseMobile();
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                isCollapsed ? "justify-center px-0" : ""
              }`}
              title="New Chat"
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>New Chat</span>}
            </Link>
          )}

          {!isCollapsed && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Recent Conversations */}
        <div className="flex-1 overflow-y-auto px-2.5 py-1">
          {!isCollapsed && (
            <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Recent Chats
            </div>
          )}

          {filteredConversations.length === 0 ? (
            !isCollapsed && (
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                {searchQuery.trim() ? "No matching chats." : "No conversations yet."}
              </div>
            )
          ) : (
            <ul className="space-y-1">
              {filteredConversations.map((conv) => {
                const isActive =
                  pathname === "/" && activeConversationId === conv.id;
                return (
                  <li key={conv.id} className="group flex items-center gap-1">
                    {onSelectConversation && pathname === "/" ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation(conv.id);
                          if (isMobile) onCloseMobile();
                        }}
                        title={conv.title}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                          isActive
                            ? "bg-[var(--accent-subtle)] text-[var(--text-primary)] font-medium border border-[var(--accent-border)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        } ${isCollapsed ? "justify-center px-0" : ""}`}
                      >
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        {!isCollapsed && (
                          <span className="truncate">{conv.title}</span>
                        )}
                      </button>
                    ) : (
                      <Link
                        href={`/?chat=${conv.id}`}
                        onClick={() => {
                          if (isMobile) onCloseMobile();
                        }}
                        title={conv.title}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
                          isCollapsed ? "justify-center px-0" : ""
                        }`}
                      >
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        {!isCollapsed && (
                          <span className="truncate">{conv.title}</span>
                        )}
                      </Link>
                    )}
                    {!isCollapsed && onDeleteConversation && pathname === "/" && (
                      <button
                        type="button"
                        onClick={() => onDeleteConversation(conv.id)}
                        aria-label={`Delete ${conv.title}`}
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] transition-opacity"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Workspace Navigation Links */}
        <nav
          aria-label="Primary Workspace Navigation"
          className="border-t border-[var(--border-subtle)] p-2.5 space-y-1"
        >
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (isMobile) onCloseMobile();
                }}
                title={item.label}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? "bg-[var(--accent-subtle)] text-[var(--text-primary)] border border-[var(--accent-border)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                } ${isCollapsed ? "justify-center px-0" : ""}`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? "text-[var(--accent)]"
                      : "text-[var(--text-muted)]"
                  }`}
                />
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="border-t border-[var(--border-subtle)] p-2.5">
          <Link
            href="/profile"
            onClick={() => {
              if (isMobile) onCloseMobile();
            }}
            title="Profile & Account"
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              pathname === "/profile"
                ? "bg-[var(--accent-subtle)] border border-[var(--accent-border)]"
                : "hover:bg-[var(--bg-hover)]"
            } ${isCollapsed ? "justify-center px-0" : ""}`}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-secondary)]">
              <User className="h-3.5 w-3.5" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {user ? user.email : "Account"}
                </p>
                <p className="truncate text-[10px] text-[var(--text-muted)]">
                  {user ? "Signed in" : "Sign in"}
                </p>
              </div>
            )}
          </Link>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-200 ${
          collapsed ? "w-16" : "w-68"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
