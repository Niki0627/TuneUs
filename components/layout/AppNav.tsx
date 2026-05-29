"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Music2, LayoutDashboard, BookHeart, LogOut, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Profile } from "@/types";

export default function AppNav({ profile }: { profile: Profile | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  if (pathname?.startsWith("/room/")) return null;

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/memories", label: "Memories", icon: BookHeart },
  ];

  return (
    <nav
      className="glass"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        padding: "12px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderRadius: 0,
        borderLeft: "none",
        borderRight: "none",
        borderTop: "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
        {/* Logo */}
        <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--gradient-brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Music2 size={14} color="#fff" />
          </div>
          <span className="gradient-text" style={{ fontFamily: "Outfit, sans-serif", fontWeight: 700, fontSize: "1rem" }}>TuneUs</span>
        </Link>

        {/* Nav links */}
        <div style={{ display: "flex", gap: 4 }}>
          {navLinks.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: "var(--radius-full)",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  color: active ? "var(--color-violet-400)" : "var(--color-text-secondary)",
                  background: active ? "rgba(139,92,246,0.1)" : "transparent",
                  transition: "all 0.15s ease",
                  textDecoration: "none",
                }}
              >
                <link.icon size={14} />
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Right: avatar + sign out */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.username} className="avatar avatar-sm" />
          ) : (
            <div className="avatar avatar-sm" style={{ background: "var(--gradient-brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <User size={14} color="#fff" />
            </div>
          )}
          <span className="hidden sm:inline" style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
            {profile?.username ?? "You"}
          </span>
        </div>
        <button
          id="nav-signout"
          onClick={signOut}
          className="btn-icon btn"
          title="Sign out"
        >
          <LogOut size={15} />
        </button>
      </div>
    </nav>
  );
}
