"use client";

import { usePlayerStore } from "@/lib/stores/playerStore";
import { Users } from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  listening: "Listening",
  away: "Away",
  typing: "Typing…",
  offline: "Offline",
};

export default function MemberList() {
  const presence = usePlayerStore((s) => s.presence);

  return (
    <div
      style={{
        borderBottom: "1px solid var(--color-border)",
        flexShrink: 0,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "10px 16px",
          borderBottom: "1px solid var(--color-border)",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Users size={14} color="var(--color-violet-400)" />
        <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>
          Members
        </span>
        <span className="badge badge-violet" style={{ padding: "2px 8px" }}>
          {presence.length}
        </span>
      </div>

      {/* Members */}
      <div style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
        {presence.length === 0 && (
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", padding: "4px 4px" }}>
            No one here yet…
          </div>
        )}
        {presence.map((p) => (
          <div
            key={p.user_id}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 4px" }}
          >
            {p.avatar_url ? (
              <img src={p.avatar_url} alt={p.username} className="avatar avatar-sm" />
            ) : (
              <div
                className="avatar avatar-sm"
                style={{
                  background: "var(--gradient-brand)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.6rem",
                  color: "#fff",
                }}
              >
                {p.username?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 500, fontSize: "0.82rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {p.username}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <div className={`presence-dot presence-${p.status}`} />
                <span style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>
                  {STATUS_LABELS[p.status] ?? p.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
