"use client";

import { useState, useEffect } from "react";
import { Memory } from "@/types";
import { BookHeart, Music2, Calendar, ArrowRight } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import Link from "next/link";

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function MemoriesClient({ memories }: { memories: (Memory & { profile?: any; room?: any })[] }) {
  const [selected, setSelected] = useState<Memory & { profile?: any; room?: any } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 24px" }}>
      {/* Header */}
      <div style={{ marginBottom: 48 }}>
        <div className="badge badge-pink" style={{ marginBottom: 16 }}>
          <BookHeart size={12} />
          Your Music Memories
        </div>
        <h2>
          A timeline of{" "}
          <span className="gradient-text">shared moments</span>
        </h2>
        <p style={{ marginTop: 8 }}>
          Every song you've bookmarked — saved forever.
        </p>
      </div>

      {memories.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "80px 24px",
            border: "1px dashed var(--color-border)",
            borderRadius: "var(--radius-xl)",
          }}
        >
          <div style={{ fontSize: "3rem", marginBottom: 16 }}>💜</div>
          <h3 style={{ marginBottom: 12 }}>No memories yet</h3>
          <p style={{ marginBottom: 24 }}>
            While listening in a room, click the bookmark icon on any song to save it as a memory.
          </p>
          <Link href="/dashboard" className="btn btn-primary">
            <Music2 size={16} />
            Go to a Room
            <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 48 }}>
          {/* Timeline */}
          <div style={{ flex: 1, position: "relative" }}>
            {/* Vertical line */}
            <div
              style={{
                position: "absolute",
                left: 20,
                top: 0,
                bottom: 0,
                width: 2,
                background: "linear-gradient(180deg, var(--color-violet-500), transparent)",
                opacity: 0.3,
              }}
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {memories.map((memory, i) => (
                <div
                  key={memory.id}
                  style={{ display: "flex", gap: 20, cursor: "pointer" }}
                  onClick={() => setSelected(memory)}
                >
                  {/* Dot */}
                  <div style={{ flexShrink: 0, position: "relative", zIndex: 1 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: selected?.id === memory.id ? "var(--gradient-brand)" : "var(--color-surface-2)",
                        border: `2px solid ${selected?.id === memory.id ? "var(--color-violet-500)" : "var(--color-border)"}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "all 0.2s ease",
                        boxShadow: selected?.id === memory.id ? "var(--shadow-glow)" : "none",
                      }}
                    >
                      <Music2 size={16} color={selected?.id === memory.id ? "#fff" : "var(--color-violet-400)"} />
                    </div>
                  </div>

                  {/* Card */}
                  <div
                    className="card"
                    style={{
                      flex: 1,
                      padding: 16,
                      transition: "all 0.2s ease",
                      borderColor: selected?.id === memory.id ? "var(--color-border-bright)" : "var(--color-border)",
                      boxShadow: selected?.id === memory.id ? "var(--shadow-glow)" : "none",
                    }}
                  >
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <img
                        src={memory.song.thumbnail}
                        alt={memory.song.title}
                        className="song-thumbnail"
                        style={{ width: 52, height: 40, borderRadius: 6, flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {memory.song.title}
                          </span>
                          {(memory.song as any).timestamp_ms !== undefined && (
                            <span className="badge badge-pink" style={{ fontSize: '0.65rem', textTransform: 'none', padding: '1px 6px', flexShrink: 0 }}>
                              Favorite @ {formatMs((memory.song as any).timestamp_ms)}
                            </span>
                          )}
                        </div>
                        <div style={{ color: "var(--color-text-muted)", fontSize: "0.78rem" }}>
                          {memory.song.artist}
                        </div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                          <Calendar size={11} />
                          {mounted ? format(new Date(memory.created_at), "MMM d, yyyy") : ""}
                        </div>
                        {memory.room && (
                          <div style={{ fontSize: "0.72rem", color: "var(--color-violet-400)", marginTop: 2 }}>
                            {memory.room.name}
                          </div>
                        )}
                      </div>
                    </div>

                    {memory.note && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: "8px 10px",
                          background: "var(--color-surface-2)",
                          borderRadius: "var(--radius-sm)",
                          borderLeft: "2px solid var(--color-violet-500)",
                          fontSize: "0.82rem",
                          color: "var(--color-text-secondary)",
                          fontStyle: "italic",
                        }}
                      >
                        "{memory.note}"
                      </div>
                    )}

                    <div style={{ marginTop: 8, fontSize: "0.72rem", color: "var(--color-text-muted)" }}>
                      Saved by {memory.profile?.username ?? "you"} {mounted ? `· ${formatDistanceToNow(new Date(memory.created_at), { addSuffix: true })}` : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detail panel */}
          {selected && (
            <div
              className="glass"
              style={{
                width: 280,
                flexShrink: 0,
                padding: 24,
                alignSelf: "flex-start",
                position: "sticky",
                top: 80,
                animation: "fade-up 0.2s ease",
              }}
            >
              <img
                src={selected.song.thumbnail}
                alt={selected.song.title}
                className="song-thumbnail"
                style={{ width: "100%", borderRadius: "var(--radius-md)", marginBottom: 16 }}
              />
              <h3 style={{ fontSize: "0.95rem", marginBottom: 4 }}>{selected.song.title}</h3>
              <p style={{ fontSize: "0.82rem", marginBottom: 16 }}>{selected.song.artist}</p>

              {selected.room && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: 4 }}>Room</div>
                  <Link
                    href={`/room/${selected.room.code}`}
                    className="badge badge-violet"
                    style={{ display: "inline-flex", gap: 4 }}
                  >
                    <Music2 size={10} />
                    {selected.room.name}
                  </Link>
                </div>
              )}

              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: 4 }}>Saved on</div>
              <div style={{ fontSize: "0.875rem", marginBottom: 16 }}>
                {mounted ? format(new Date(selected.created_at), "MMMM d, yyyy") : ""}
              </div>

              <a
                href={selected.song.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
              >
                <Music2 size={14} />
                Open on YouTube
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
