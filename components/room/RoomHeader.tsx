"use client";

import { Room } from "@/types";
import { Users, Copy, UserPlus, Shuffle, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { usePlayerStore } from "@/lib/stores/playerStore";

export default function RoomHeader({ room }: { room: Room }) {
  const presence = usePlayerStore((s) => s.presence);

  function copyInviteLink() {
    const url = `${window.location.origin}/room/${room.code}`;
    navigator.clipboard.writeText(url);
    toast.success("Invite link copied! 💜");
  }

  return (
    <div
      style={{
        padding: "16px 24px",
        borderBottom: "1px solid var(--color-border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "rgba(10, 10, 15, 0.4)",
        backdropFilter: "blur(20px)",
        flexShrink: 0,
      }}
    >
      {/* Left side: Room metadata */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#fff", fontFamily: "Outfit, sans-serif" }}>
            {room.name}
          </h2>
          
          <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--color-text-secondary)" }}>
            <Users size={12} />
            <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>{presence.length}</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 8px",
              borderRadius: "4px",
              background: "rgba(239, 68, 68, 0.15)",
              color: "#ef4444",
              fontSize: "0.62rem",
              fontWeight: 700,
              letterSpacing: "0.05em",
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: "50%",
                background: "#ef4444",
                animation: "pulse-ring 1.5s infinite",
              }}
            />
            LIVE
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: "0.72rem", color: "var(--color-text-secondary)" }}>
            Room code: <strong style={{ color: "#fff" }}>{room.code}</strong>
          </span>
          <button
            onClick={copyInviteLink}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--color-text-secondary)",
              display: "flex",
              alignItems: "center",
              padding: 2,
              transition: "color 0.15s",
            }}
            title="Copy room invite link"
            onMouseEnter={(e) => e.currentTarget.style.color = "#fff"}
            onMouseLeave={(e) => e.currentTarget.style.color = "var(--color-text-secondary)"}
          >
            <Copy size={11} />
          </button>
        </div>
      </div>

      {/* Right side actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button
          onClick={copyInviteLink}
          className="btn btn-secondary"
          style={{
            padding: "6px 14px",
            fontSize: "0.78rem",
            background: "rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "12px",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            gap: 6,
            height: 32,
          }}
        >
          <UserPlus size={12} />
          <span>Invite</span>
        </button>

        <button
          className="btn btn-icon"
          style={{ width: 32, height: 32, borderRadius: "10px", background: "transparent", borderColor: "rgba(255,255,255,0.08)" }}
          title="Shuffle sync"
        >
          <Shuffle size={13} color="var(--color-text-secondary)" />
        </button>

        <button
          className="btn btn-icon"
          style={{ width: 32, height: 32, borderRadius: "10px", background: "transparent", borderColor: "rgba(255,255,255,0.08)" }}
          title="More actions"
        >
          <MoreHorizontal size={13} color="var(--color-text-secondary)" />
        </button>
      </div>
    </div>
  );
}
