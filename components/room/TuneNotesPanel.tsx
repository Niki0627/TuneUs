"use client";

import { useEffect, useState } from "react";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { createClient } from "@/lib/supabase/client";
import { Room, Profile, Song } from "@/types";
import { Music, MessageSquarePlus, Trash2, Clock, Send, Play, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Props {
  room: Room;
  currentUser: Profile;
}

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function TuneNotesPanel({ room, currentUser }: Props) {
  const supabase = createClient();
  const { roomState, setRoomState, localPosition } = usePlayerStore();
  const [notes, setNotes] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [sharing, setSharing] = useState(false);

  const song = roomState?.current_song;

  // Fetch Tune Notes for current song in the room
  const fetchNotes = async () => {
    if (!song) return;
    const { data, error } = await supabase
      .from("memories")
      .select("*, profile:profiles(*)")
      .eq("room_id", room.id);

    if (error) {
      console.error("Error loading notes:", error);
      return;
    }

    // Filter memories that are timestamped for the active song
    const songNotes = (data ?? [])
      .filter((m) => m.song && m.song.id === song.id && m.song.timestamp_ms !== undefined)
      .sort((a, b) => a.song.timestamp_ms - b.song.timestamp_ms);

    setNotes(songNotes);
  };

  useEffect(() => {
    fetchNotes();

    // Subscribe to realtime updates for memories in the room
    const channel = supabase
      .channel(`room:${room.id}:notes`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "memories", filter: `room_id=eq.${room.id}` },
        () => {
          fetchNotes();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [song?.id, room.id]);

  async function shareNote(e: React.FormEvent) {
    e.preventDefault();
    if (!song || !content.trim()) return;

    setSharing(true);
    const timestampMs = localPosition;

    const { error } = await supabase.from("memories").insert({
      room_id: room.id,
      song: {
        ...song,
        timestamp_ms: timestampMs, // Mark the timestamp of this note
      },
      note: content.trim(),
      created_by: currentUser.id,
    });

    setSharing(false);
    if (error) {
      toast.error("Failed to share note");
    } else {
      setContent("");
      toast.success("Note shared! 💜");
      fetchNotes();
    }
  }

  async function deleteNote(id: string) {
    const { error } = await supabase.from("memories").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete note");
    } else {
      toast.success("Note removed");
      fetchNotes();
    }
  }

  async function seekToNote(timestampMs: number) {
    if (!song) return;
    const newState = {
      room_id: room.id,
      current_song: song,
      position_ms: timestampMs,
      is_playing: true,
      updated_by: currentUser.id,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("room_state")
      .upsert(newState, { onConflict: "room_id" });

    if (error) {
      toast.error("Failed to sync playback");
    } else {
      setRoomState(newState as any);
      toast.success(`Jumped to ${formatMs(timestampMs)} 🎵`);
    }
  }

  if (!song) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--color-text-muted)",
          padding: 24,
          textAlign: "center",
        }}
      >
        <Music size={24} style={{ marginBottom: 12, opacity: 0.5 }} />
        <p style={{ fontSize: "0.85rem" }}>Select a song to start sharing moments</p>
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "rgba(0, 0, 0, 0.2)",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "12px 20px",
          borderBottom: "1px solid var(--color-border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <MessageSquarePlus size={14} color="var(--color-violet-400)" />
          <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>Tune Notes</span>
          <span className="badge badge-violet" style={{ padding: "2px 8px" }}>{notes.length}</span>
        </div>
      </div>

      {/* Notes list */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "24px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
        className="custom-scrollbar"
      >
        {notes.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: "var(--color-text-muted)",
              fontSize: "0.85rem",
              padding: "40px 0",
            }}
          >
            No notes left on this song yet. Be the first to add a Moment Note at your favorite moment!
          </div>
        ) : (
          notes.map((note) => {
            const isMe = note.created_by === currentUser.id;
            return (
              <div
                key={note.id}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                  position: "relative",
                }}
              >
                {/* User avatar */}
                <div style={{ flexShrink: 0 }}>
                  {note.profile?.avatar_url ? (
                    <img
                      src={note.profile.avatar_url}
                      alt={note.profile.username}
                      className="avatar avatar-md"
                      style={{ border: "2px solid var(--color-border-bright)" }}
                    />
                  ) : (
                    <div
                      className="avatar avatar-md"
                      style={{
                        background: "var(--gradient-brand)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "0.8rem",
                        color: "#fff",
                        border: "2px solid var(--color-border-bright)",
                      }}
                    >
                      {note.profile?.username?.[0]?.toUpperCase() ?? "?"}
                    </div>
                  )}
                </div>

                {/* Moment-Note Style bubble */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--color-text-secondary)" }}>
                      {note.profile?.username ?? "someone"}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button
                        onClick={() => seekToNote(note.song.timestamp_ms)}
                        style={{
                          background: "rgba(139, 92, 246, 0.15)",
                          border: "1px solid var(--color-border)",
                          borderRadius: "var(--radius-full)",
                          color: "var(--color-violet-400)",
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          padding: "2px 8px",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          cursor: "pointer",
                        }}
                        title="Seek to this part"
                      >
                        <Clock size={9} />
                        {formatMs(note.song.timestamp_ms)}
                      </button>
                      {isMe && (
                        <button
                          onClick={() => deleteNote(note.id)}
                          style={{
                            background: "none",
                            border: "none",
                            color: "var(--color-text-muted)",
                            cursor: "pointer",
                            padding: 2,
                            display: "flex",
                            alignItems: "center",
                          }}
                          className="hover:text-red-400"
                          title="Delete note"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Note Bubble */}
                  <div
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid var(--color-border)",
                      padding: "10px 14px",
                      borderRadius: "0px 14px 14px 14px",
                      fontSize: "0.85rem",
                      lineHeight: 1.4,
                      color: "var(--color-text-primary)",
                      display: "inline-block",
                      maxWidth: "100%",
                      wordBreak: "break-word",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    }}
                  >
                    {note.note}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input section */}
      <div
        style={{
          padding: "12px 16px 20px",
          borderTop: "1px solid var(--color-border)",
          background: "var(--color-surface)",
          flexShrink: 0,
        }}
      >
        <form onSubmit={shareNote} style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {/* Current progress badge */}
          <div
            style={{
              padding: "8px 12px",
              background: "rgba(139, 92, 246, 0.1)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              fontSize: "0.78rem",
              fontWeight: 600,
              color: "var(--color-violet-400)",
              display: "flex",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
            }}
          >
            <Clock size={12} />
            <span>{formatMs(localPosition)}</span>
          </div>

          <input
            id="note-input"
            className="input"
            placeholder="Drop a Moment Note at this moment..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={60}
            disabled={sharing}
            style={{ flex: 1 }}
          />

          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: "0 16px", height: 40, borderRadius: "var(--radius-md)" }}
            disabled={sharing || !content.trim()}
          >
            {sharing ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Send size={15} />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
