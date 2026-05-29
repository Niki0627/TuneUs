"use client";

import { usePlayerStore } from "@/lib/stores/playerStore";
import { Song, Profile } from "@/types";
import { Play, Pause, SkipForward, SkipBack, Shuffle, RotateCcw, Heart, Volume2, VolumeX, MoreHorizontal, User } from "lucide-react";
import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function NowPlayingCard({ currentUser, initialMembers }: { currentUser: Profile; initialMembers: any[] }) {
  const { roomState, localPosition, togglePlay, skip, seekTo, presence } = usePlayerStore();
  const [shuffleActive, setShuffleActive] = useState(false);
  const [repeatActive, setRepeatActive] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const song: Song | null = roomState?.current_song ?? null;
  const isPlaying = roomState?.is_playing ?? false;

  // Find profile of the user who requested/updated the current track
  const requesterId = roomState?.updated_by;
  const requester = initialMembers.find(m => m.user_id === requesterId)?.profile || 
                    presence.find(p => p.user_id === requesterId) ||
                    (requesterId === currentUser.id ? currentUser : null);

  const progress = song?.duration_ms ? localPosition / song.duration_ms : 0;

  function handleProgressBarClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!song || !song.duration_ms || !seekTo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const ms = Math.floor(ratio * song.duration_ms);
    seekTo(ms);
  }

  if (!song) {
    return (
      <div
        style={{
          padding: "40px",
          textAlign: "center",
          color: "var(--color-text-secondary)",
          background: "rgba(17, 17, 24, 0.4)",
          backdropFilter: "blur(20px)",
          borderRadius: "var(--radius-xl)",
          border: "1px solid var(--color-border)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
        }}
      >
        <span style={{ fontSize: "2rem" }}>🎵</span>
        <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#fff" }}>No song playing right now</h3>
        <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", maxWidth: 300 }}>
          Search for your favorite tracks below or select from recommendations to start the vibes!
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        background: "radial-gradient(circle at 80% 50%, rgba(236, 72, 153, 0.1) 0%, rgba(13, 13, 20, 0.85) 60%)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-xl)",
        padding: "24px 28px",
        overflow: "hidden",
        boxShadow: "var(--shadow-elevated)",
        display: "flex",
        flexDirection: "row",
        gap: 28,
        alignItems: "center",
        flexWrap: "wrap",
      }}
    >
      {/* Visual background glow */}
      <div
        style={{
          position: "absolute",
          top: "-50%",
          left: "-30%",
          width: "160%",
          height: "200%",
          background: "radial-gradient(circle, rgba(139, 92, 246, 0.08) 0%, rgba(236, 72, 153, 0.02) 40%, transparent 70%)",
          filter: "blur(60px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* Album Art Cover (Left side) */}
      <div
        style={{
          position: "relative",
          width: 180,
          height: 180,
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          boxShadow: "0 12px 36px rgba(0,0,0,0.6)",
          flexShrink: 0,
          zIndex: 1,
          border: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <img
          src={song.thumbnail}
          alt={song.title}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transition: "transform 0.5s ease",
          }}
        />
        {isPlaying && (
          <div
            style={{
              position: "absolute",
              bottom: 12,
              right: 12,
              background: "rgba(0,0,0,0.6)",
              padding: "4px 8px",
              borderRadius: "var(--radius-full)",
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: "0.6rem",
              fontWeight: 600,
              color: "#fff",
              backdropFilter: "blur(4px)",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "var(--color-pink-500)",
                animation: "pulse-ring 1.5s infinite",
              }}
            />
            PLAYING
          </div>
        )}
      </div>

      {/* Playback info and controls (Right side) */}
      <div style={{ flex: 1, minWidth: 260, display: "flex", flexDirection: "column", zIndex: 1 }}>
        <span style={{ fontSize: "0.72rem", color: "var(--color-pink-400)", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 6 }}>
          NOW PLAYING
        </span>
        <h2
          style={{
            fontSize: "1.5rem",
            fontWeight: 800,
            color: "#fff",
            marginBottom: 4,
            lineHeight: 1.25,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontFamily: "Outfit, sans-serif",
          }}
          title={song.title}
        >
          {song.title}
        </h2>
        <div style={{ fontSize: "0.9rem", color: "var(--color-text-secondary)", fontWeight: 500, marginBottom: 12 }}>
          {song.artist}
        </div>

        {/* Requested by badge row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(255,255,255,0.03)",
              padding: "4px 10px 4px 6px",
              borderRadius: "var(--radius-full)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            {requester?.avatar_url ? (
              <img src={requester.avatar_url} alt={requester.username} className="avatar avatar-sm" style={{ width: 20, height: 20 }} />
            ) : (
              <div className="avatar avatar-sm" style={{ width: 20, height: 20, background: "var(--gradient-brand)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.55rem", color: "#fff" }}>
                <User size={10} />
              </div>
            )}
            <span style={{ fontSize: "0.72rem", color: "var(--color-text-secondary)", fontWeight: 500 }}>
              Requested by <strong style={{ color: "#fff" }}>{requester?.username ?? "System"}</strong>
            </span>
          </div>

          {/* Mini controls next to requester */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              className="btn btn-icon"
              style={{ width: 28, height: 28, borderRadius: "50%", background: "transparent", borderColor: "transparent" }}
              onClick={() => setIsLiked(!isLiked)}
            >
              <Heart size={14} fill={isLiked ? "var(--color-pink-500)" : "none"} color={isLiked ? "var(--color-pink-500)" : "var(--color-text-secondary)"} />
            </button>
            <button
              className="btn btn-icon"
              style={{ width: 28, height: 28, borderRadius: "50%", background: "transparent", borderColor: "transparent" }}
              onClick={() => setIsMuted(!isMuted)}
            >
              {isMuted ? <VolumeX size={14} color="var(--color-text-secondary)" /> : <Volume2 size={14} color="var(--color-text-secondary)" />}
            </button>
            <button
              className="btn btn-icon"
              style={{ width: 28, height: 28, borderRadius: "50%", background: "transparent", borderColor: "transparent" }}
            >
              <MoreHorizontal size={14} color="var(--color-text-secondary)" />
            </button>
          </div>
        </div>

        {/* Timeline progress slider */}
        <div style={{ marginBottom: 16 }}>
          <div
            className="progress-bar"
            style={{
              height: 4,
              background: "rgba(255,255,255,0.06)",
              borderRadius: 2,
              cursor: "pointer",
              position: "relative",
            }}
            onClick={handleProgressBarClick}
          >
            <div
              className="progress-fill"
              style={{
                width: `${Math.min(progress * 100, 100)}%`,
                background: "var(--color-pink-500)",
                borderRadius: 2,
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  right: -4,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "var(--color-pink-500)",
                  boxShadow: "0 0 8px var(--color-pink-500)",
                }}
              />
            </div>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "0.72rem",
              color: "var(--color-text-secondary)",
              marginTop: 6,
              fontWeight: 500,
            }}
          >
            <span>{formatMs(localPosition)}</span>
            <span>{formatMs(song.duration_ms)}</span>
          </div>
        </div>

        {/* Player controls */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16 }}>
          <button
            onClick={() => setShuffleActive(!shuffleActive)}
            className="btn btn-icon"
            style={{ width: 34, height: 34, borderRadius: "50%", background: "transparent", border: "none", color: shuffleActive ? "var(--color-pink-400)" : "var(--color-text-muted)" }}
            title="Shuffle"
          >
            <Shuffle size={14} />
          </button>
          <button
            onClick={() => seekTo?.(0)}
            className="btn btn-icon"
            style={{ width: 34, height: 34, borderRadius: "50%", background: "transparent", border: "none", color: "var(--color-text-secondary)" }}
            title="Restart track"
          >
            <SkipBack size={14} />
          </button>

          <button
            onClick={togglePlay}
            className="btn btn-primary"
            style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              padding: 0,
              background: "var(--color-pink-500)",
              color: "#fff",
              boxShadow: "0 4px 16px rgba(236, 72, 153, 0.4)",
            }}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" style={{ marginLeft: 3 }} />}
          </button>

          <button
            onClick={skip}
            className="btn btn-icon"
            style={{ width: 34, height: 34, borderRadius: "50%", background: "transparent", border: "none", color: "var(--color-text-secondary)" }}
            title="Skip track"
          >
            <SkipForward size={14} />
          </button>
          <button
            onClick={() => setRepeatActive(!repeatActive)}
            className="btn btn-icon"
            style={{ width: 34, height: 34, borderRadius: "50%", background: "transparent", border: "none", color: repeatActive ? "var(--color-pink-400)" : "var(--color-text-muted)" }}
            title="Repeat"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
