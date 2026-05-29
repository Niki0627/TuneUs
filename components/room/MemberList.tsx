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
  const roomState = usePlayerStore((s) => s.roomState);
  const isPlaying = roomState?.is_playing ?? false;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "16px 20px 12px",
          display: "flex",
          alignItems: "center",
          gap: 8,
          flexShrink: 0,
        }}
      >
        <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "#fff", letterSpacing: "0.02em" }}>
          Members ({presence.length})
        </span>
      </div>

      {/* Members List */}
      <div
        className="custom-scrollbar"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "0 12px 12px",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        {presence.length === 0 && (
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", padding: "12px 8px" }}>
            No one here yet…
          </div>
        )}
        {presence.map((p) => (
          <div
            key={p.user_id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 12px",
              borderRadius: "var(--radius-md)",
              background: "rgba(255, 255, 255, 0.015)",
              border: "1px solid rgba(255,255,255,0.01)",
              transition: "background 0.2s ease",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
              <div style={{ position: "relative", flexShrink: 0 }}>
                {p.avatar_url ? (
                  <img src={p.avatar_url} alt={p.username} className="avatar avatar-sm" style={{ width: 32, height: 32 }} />
                ) : (
                  <div
                    className="avatar avatar-sm"
                    style={{
                      width: 32,
                      height: 32,
                      background: "var(--gradient-brand)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.75rem",
                      color: "#fff",
                      fontWeight: 600,
                    }}
                  >
                    {p.username?.[0]?.toUpperCase() ?? "?"}
                  </div>
                )}
                <div
                  style={{
                    position: "absolute",
                    bottom: -1,
                    right: -1,
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: p.status === "listening" ? "#4ade80" : "var(--color-text-muted)",
                    border: "2px solid #0a0a0f",
                  }}
                />
              </div>
              
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.82rem", color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {p.username}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                  <span style={{ fontSize: "0.7rem", color: p.status === "listening" ? "#4ade80" : "var(--color-text-muted)", fontWeight: 500 }}>
                    {STATUS_LABELS[p.status] ?? p.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Equalizer animation on the right for listening members */}
            {p.status === "listening" && isPlaying && (
              <div className="waveform" style={{ height: 12, gap: 2, marginRight: 4, flexShrink: 0 }}>
                <div className="waveform-bar" style={{ width: 2, height: 12, background: "var(--color-pink-500)" }} />
                <div className="waveform-bar" style={{ width: 2, height: 12, background: "var(--color-pink-500)" }} />
                <div className="waveform-bar" style={{ width: 2, height: 12, background: "var(--color-pink-500)" }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
