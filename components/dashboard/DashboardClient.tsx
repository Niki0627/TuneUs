"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Room } from "@/types";
import { Plus, LogIn, Music2, Users, Clock, Trash2, X, Loader2, ArrowRight, Hash } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

// ─── helpers ──────────────────────────────────
function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// ─── Create Room Modal ─────────────────────────
function CreateRoomModal({
  onClose,
  userId,
}: {
  onClose: () => void;
  userId: string;
}) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function createRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);

    const code = generateCode();

    // Create room
    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .insert({ name: name.trim(), code, owner_id: userId })
      .select()
      .single();

    if (roomError || !room) {
      toast.error("Failed to create room");
      setLoading(false);
      return;
    }

    // Add owner as member
    await supabase.from("room_members").insert({
      room_id: room.id,
      user_id: userId,
      role: "owner",
    });

    // Init room state
    await supabase.from("room_state").insert({
      room_id: room.id,
      current_song: null,
      position_ms: 0,
      is_playing: false,
      updated_by: userId,
    });

    toast.success(`Room "${room.name}" created!`);
    router.push(`/room/${room.code}`);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
        padding: 24,
        backdropFilter: "blur(6px)",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="glass"
        style={{ width: "100%", maxWidth: 420, padding: 32, animation: "fade-up 0.25s ease" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h3>Create a Room</h3>
          <button className="btn btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={createRoom} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", marginBottom: 8, fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
              Room Name
            </label>
            <input
              id="create-room-name"
              className="input"
              placeholder="Late Night Vibes"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              maxLength={50}
            />
          </div>
          <button
            id="create-room-submit"
            type="submit"
            className="btn btn-primary"
            disabled={loading || !name.trim()}
          >
            {loading ? <Loader2 size={16} style={{ animation: "spin-slow 1s linear infinite" }} /> : <Plus size={16} />}
            Create Room
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Join Room Modal ───────────────────────────
function JoinRoomModal({
  onClose,
  userId,
}: {
  onClose: () => void;
  userId: string;
}) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function joinRoom(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length < 6) return;
    setLoading(true);

    const { data: room, error } = await supabase
      .from("rooms")
      .select("*")
      .eq("code", trimmed)
      .single();

    if (error || !room) {
      toast.error("Room not found. Check the code and try again.");
      setLoading(false);
      return;
    }

    router.push(`/room/${room.code}`);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
        padding: 24,
        backdropFilter: "blur(6px)",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="glass"
        style={{ width: "100%", maxWidth: 420, padding: 32, animation: "fade-up 0.25s ease" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h3>Join a Room</h3>
          <button className="btn btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={joinRoom} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", marginBottom: 8, fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
              6-digit Room Code
            </label>
            <input
              id="join-room-code"
              className="input"
              placeholder="ABCD12"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
              maxLength={6}
              style={{ letterSpacing: "0.2em", fontSize: "1.1rem", textAlign: "center" }}
              autoFocus
            />
          </div>
          <button
            id="join-room-submit"
            type="submit"
            className="btn btn-primary"
            disabled={loading || code.trim().length < 6}
          >
            {loading ? <Loader2 size={16} style={{ animation: "spin-slow 1s linear infinite" }} /> : <LogIn size={16} />}
            Join Room
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Room Card ──────────────────────────────────
function RoomCard({ room, userId, onDelete }: { room: Room & { role: string }; userId: string; onDelete: (id: string) => void }) {
  const router = useRouter();
  const supabase = createClient();

  async function deleteRoom() {
    if (!confirm(`Delete "${room.name}"?`)) return;
    const { error } = await supabase.from("rooms").delete().eq("id", room.id);
    if (error) { toast.error("Failed to delete room"); return; }
    toast.success("Room deleted");
    onDelete(room.id);
  }

  return (
    <div
      className="card glass-hover"
      style={{ cursor: "pointer", position: "relative" }}
      onClick={() => router.push(`/room/${room.code}`)}
    >
      {/* Gradient accent */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "var(--gradient-brand)", borderRadius: "var(--radius-xl) var(--radius-xl) 0 0" }} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: "var(--radius-md)",
            background: "rgba(139,92,246,0.15)",
            border: "1px solid rgba(139,92,246,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Music2 size={20} color="var(--color-violet-400)" />
        </div>
        {room.owner_id === userId && (
          <button
            className="btn btn-icon"
            style={{ width: 32, height: 32 }}
            onClick={(e) => { e.stopPropagation(); deleteRoom(); }}
            title="Delete room"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      <h3 style={{ fontSize: "1rem", marginBottom: 6 }}>{room.name}</h3>

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <div className="badge badge-violet" style={{ gap: 4 }}>
          <Hash size={10} />
          {room.code}
        </div>
        {room.role === "owner" && (
          <div className="badge badge-pink">Owner</div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontSize: "0.78rem",
          color: "var(--color-text-muted)",
        }}
      >
        <Clock size={12} />
        Created {formatDistanceToNow(new Date(room.created_at), { addSuffix: true })}
      </div>

      <div
        className="btn btn-ghost"
        style={{
          marginTop: 16,
          width: "100%",
          justifyContent: "center",
          padding: "8px",
          fontSize: "0.82rem",
        }}
      >
        Enter Room
        <ArrowRight size={14} />
      </div>
    </div>
  );
}

// ─── Main Dashboard ─────────────────────────────
export default function DashboardClient({
  rooms: initialRooms,
  userId,
}: {
  rooms: (Room & { role: string })[];
  userId: string;
}) {
  const [rooms, setRooms] = useState(initialRooms);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 24px" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 48,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h2 style={{ marginBottom: 8 }}>Your Rooms</h2>
          <p>Start a listening session or create a new space.</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button
            id="dashboard-join-btn"
            className="btn btn-ghost"
            onClick={() => setShowJoin(true)}
          >
            <LogIn size={16} />
            Join Room
          </button>
          <button
            id="dashboard-create-btn"
            className="btn btn-primary"
            onClick={() => setShowCreate(true)}
          >
            <Plus size={16} />
            Create Room
          </button>
        </div>
      </div>

      {/* Rooms grid */}
      {rooms.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "80px 24px",
            borderRadius: "var(--radius-xl)",
            border: "1px dashed var(--color-border)",
          }}
        >
          <div style={{ fontSize: "3rem", marginBottom: 16 }}>🎵</div>
          <h3 style={{ marginBottom: 12 }}>No rooms yet</h3>
          <p style={{ marginBottom: 24 }}>
            Create your first room or join a friend's with their room code.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button className="btn btn-ghost" onClick={() => setShowJoin(true)}>
              <LogIn size={16} /> Join with Code
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Create Room
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 20,
          }}
        >
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              userId={userId}
              onDelete={(id) => setRooms((prev) => prev.filter((r) => r.id !== id))}
            />
          ))}
        </div>
      )}

      {showCreate && <CreateRoomModal userId={userId} onClose={() => setShowCreate(false)} />}
      {showJoin && <JoinRoomModal userId={userId} onClose={() => setShowJoin(false)} />}
    </div>
  );
}
