"use client";

import { Room } from "@/types";
import { Hash, Share2, Users } from "lucide-react";
import { toast } from "sonner";
import { usePlayerStore } from "@/lib/stores/playerStore";

export default function RoomHeader({ room }: { room: Room }) {
  const presence = usePlayerStore((s) => s.presence);

  function copyInviteLink() {
    const url = `${window.location.origin}/room/${room.code}`;
    navigator.clipboard.writeText(url);
    toast.success("Invite link copied!");
  }

  return (
    <div
      style={{
        padding: "12px 20px",
        borderBottom: "1px solid var(--color-border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "var(--color-surface)",
        flexShrink: 0,
      }}
    >
      <div>
        <h3 style={{ fontSize: "1rem", marginBottom: 2 }}>{room.name}</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div className="badge badge-violet" style={{ gap: 4 }}>
            <Hash size={10} />
            {room.code}
          </div>
          <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
            <Users size={11} />
            {presence.length} listening
          </span>
        </div>
      </div>
      <button
        id="room-share-btn"
        className="btn btn-ghost"
        style={{ padding: "8px 14px", fontSize: "0.82rem" }}
        onClick={copyInviteLink}
      >
        <Share2 size={14} />
        Share Room
      </button>
    </div>
  );
}
