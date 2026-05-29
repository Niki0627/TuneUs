"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { createClient } from "@/lib/supabase/client";
import { Room, Profile, Song } from "@/types";
import {
  Play, Pause, SkipForward, Volume2, VolumeX, Heart, BookmarkPlus, Loader2
} from "lucide-react";
import { toast } from "sonner";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function parseDate(dateStr: any): Date {
  if (!dateStr) return new Date();
  if (typeof dateStr === "string") {
    // Replace space with T to be compliant with all standard browser date parsers
    const formatted = dateStr.replace(" ", "T");
    return new Date(formatted);
  }
  return new Date(dateStr);
}

export default function PlayerBar({ room, currentUser }: { room: Room; currentUser: Profile }) {
  const supabase = createClient();
  const { roomState, setRoomState, localPosition, setLocalPosition, playerReady, setPlayerReady, queue, setQueue } = usePlayerStore();
  const playerRef = useRef<any>(null);
  const iframeRef = useRef<HTMLDivElement>(null);
  const tickerRef = useRef<any>(null);
  const isSyncing = useRef(false);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const [savingMemory, setSavingMemory] = useState(false);

  const song: Song | null = roomState?.current_song ?? null;
  const isPlaying = roomState?.is_playing ?? false;

  // Load YouTube IFrame API
  useEffect(() => {
    setPlayerReady(false); // Reset playerReady on mount to prevent stale cached states
    const checkAndInit = () => {
      if (window.YT && window.YT.Player) {
        initPlayer();
        return true;
      }
      return false;
    };

    if (checkAndInit()) return;

    // Check if script is already added, if not, add it
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }

    // Set callback
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      initPlayer();
    };

    // Polling fallback for fast/cached loads
    const interval = setInterval(() => {
      if (checkAndInit()) {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  function initPlayer() {
    if (!iframeRef.current || playerRef.current) return;
    playerRef.current = new window.YT.Player(iframeRef.current, {
      height: "0",
      width: "0",
      playerVars: { controls: 0, modestbranding: 1, rel: 0 },
      events: {
        onReady: () => setPlayerReady(true),
        onStateChange: (e: any) => {
          // YT.PlayerState.ENDED = 0
          if (e.data === 0) handleSongEnded();
        },
      },
    });
  }

  // Sync player when roomState changes
  useEffect(() => {
    if (!playerReady || !playerRef.current || !roomState) return;
    const player = playerRef.current;
    if (typeof player.cueVideoById !== "function") return;
    isSyncing.current = true;

    const song = roomState.current_song;

    if (!song) {
      player.stopVideo?.();
      isSyncing.current = false;
      return;
    }

    const currentVideoId = player.getVideoData?.()?.video_id;
    
    // Only calculate elapsed duration since last update if the song is currently playing
    let elapsed = roomState.is_playing ? (Date.now() - parseDate(roomState.updated_at).getTime()) : 0;
    if (isNaN(elapsed) || elapsed < 0) {
      elapsed = 0;
    }
    const targetPositionSec = Math.max(0, (roomState.position_ms + elapsed) / 1000);

    if (currentVideoId !== song.id) {
      // Load new video
      if (roomState.is_playing) {
        player.loadVideoById({ videoId: song.id, startSeconds: targetPositionSec });
      } else {
        player.cueVideoById({ videoId: song.id, startSeconds: targetPositionSec });
      }
    } else {
      // Same video — only seek if desync is significant (> 2s) to prevent audio stutter
      const currentLocalTimeSec = player.getCurrentTime?.() ?? 0;
      if (Math.abs(currentLocalTimeSec - targetPositionSec) > 2) {
        player.seekTo(targetPositionSec, true);
      }
      
      if (roomState.is_playing) {
        player.playVideo();
      } else {
        player.pauseVideo();
      }
    }

    setTimeout(() => { isSyncing.current = false; }, 500);
  }, [roomState, playerReady]);

  // Volume
  useEffect(() => {
    if (!playerReady || !playerRef.current) return;
    if (typeof playerRef.current.setVolume === "function") {
      playerRef.current.setVolume(muted ? 0 : volume);
    }
  }, [volume, muted, playerReady]);

  // Local position ticker
  useEffect(() => {
    clearInterval(tickerRef.current);
    if (!isPlaying || !song) return;
    tickerRef.current = setInterval(() => {
      const current = usePlayerStore.getState().localPosition;
      setLocalPosition(Math.min(current + 1000, song.duration_ms || Infinity));
    }, 1000);
    return () => clearInterval(tickerRef.current);
  }, [isPlaying, song]);

  // Sync localPosition from roomState
  useEffect(() => {
    if (!roomState) return;
    let elapsed = isPlaying ? (Date.now() - parseDate(roomState.updated_at).getTime()) : 0;
    if (isNaN(elapsed) || elapsed < 0) {
      elapsed = 0;
    }
    setLocalPosition(roomState.position_ms + elapsed);
  }, [roomState]);

  async function broadcastState(updates: Partial<{ is_playing: boolean; position_ms: number; current_song: Song | null }>) {
    const newState = {
      room_id: room.id,
      current_song: song,
      position_ms: localPosition,
      is_playing: isPlaying,
      updated_by: currentUser.id,
      updated_at: new Date().toISOString(),
      ...updates,
    };

    await supabase
      .from("room_state")
      .upsert(newState, { onConflict: "room_id" });

    setRoomState({ ...newState } as any);
  }

  async function togglePlay() {
    const currentPositionSec = playerRef.current?.getCurrentTime?.() ?? 0;
    await broadcastState({
      is_playing: !isPlaying,
      position_ms: currentPositionSec * 1000,
    });
  }

  async function skip() {
    if (queue.length === 0) return;
    const next = queue[0];
    // Remove from queue
    await supabase.from("queue_tracks").delete().eq("id", next.id);
    // Reorder
    const remaining = queue.slice(1);
    for (let i = 0; i < remaining.length; i++) {
      await supabase.from("queue_tracks").update({ position: i }).eq("id", remaining[i].id);
    }
    setQueue(remaining);
    await broadcastState({ current_song: next.song, position_ms: 0, is_playing: true });
  }

  async function handleSongEnded() {
    // Only the lexicographically first active member in presence elects to skip.
    // This prevents duplicate skips when multiple clients reach the end of the video at once.
    const presenceList = usePlayerStore.getState().presence;
    const sortedMembers = [...presenceList].sort((a, b) => a.user_id.localeCompare(b.user_id));
    const isHost = sortedMembers[0]?.user_id === currentUser.id;
    if (!isHost) return;

    await skip();
  }

  function seekTo(e: React.MouseEvent<HTMLDivElement>) {
    if (!song || !song.duration_ms) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const ms = Math.floor(ratio * song.duration_ms);
    broadcastState({ position_ms: ms });
  }

  async function saveMemory() {
    if (!song) return;
    setSavingMemory(true);
    await supabase.from("memories").insert({
      room_id: room.id,
      song,
      note: null,
      created_by: currentUser.id,
    });
    setSavingMemory(false);
    toast.success("Memory saved! 💜");
  }

  const progress = song?.duration_ms ? localPosition / song.duration_ms : 0;

  return (
    <div
      style={{
        position: "relative",
        background: "rgba(17, 17, 24, 0.75)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderBottom: "1px solid var(--color-border)",
        padding: "24px 28px",
        flexShrink: 0,
        overflow: "hidden",
        boxShadow: "var(--shadow-card)",
      }}
    >
      {/* Blurred album art color glow */}
      {song && (
        <div
          style={{
            position: "absolute",
            top: "-60%",
            left: "-20%",
            width: "140%",
            height: "220%",
            background: `radial-gradient(circle, rgba(139, 92, 246, 0.12) 0%, rgba(236, 72, 153, 0.04) 40%, transparent 70%)`,
            filter: "blur(80px)",
            opacity: isPlaying ? 0.95 : 0.5,
            transition: "all 1s ease",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      )}

      {/* Hidden YouTube player */}
      <div ref={iframeRef} style={{ display: "none" }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Song info row */}
        {song ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 20 }}>
              {/* Spinning Vinyl Record Disc */}
              <div
                style={{
                  position: "relative",
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: "radial-gradient(circle, #2d2d38 0%, #111118 60%, #000000 100%)",
                  border: "4px solid #181822",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.6), inset 0 0 10px rgba(255,255,255,0.05)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  animation: isPlaying ? "spin-slow 10s linear infinite" : "none",
                  flexShrink: 0,
                  transition: "transform 0.4s var(--ease-spring)",
                }}
              >
                {/* Vinyl Grooves */}
                <div style={{ position: "absolute", inset: 6, borderRadius: "50%", border: "1px dashed rgba(255,255,255,0.025)" }} />
                <div style={{ position: "absolute", inset: 12, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.02)" }} />
                <div style={{ position: "absolute", inset: 18, borderRadius: "50%", border: "1px dashed rgba(255,255,255,0.025)" }} />

                {/* Song artwork label */}
                <img
                  src={song.thumbnail}
                  alt={song.title}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: "1.5px solid #111118",
                  }}
                />

                {/* Spindle center hole */}
                <div
                  style={{
                    position: "absolute",
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--color-bg)",
                    border: "1px solid #333",
                  }}
                />
              </div>

              {/* Title & Artist */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "1.05rem",
                    color: "#ffffff",
                    marginBottom: 4,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {song.title}
                </div>
                <div style={{ color: "var(--color-text-secondary)", fontSize: "0.85rem", fontWeight: 500 }}>
                  {song.artist}
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  id="player-save-memory"
                  className="btn btn-icon"
                  style={{ width: 36, height: 36, borderRadius: "50%" }}
                  title="Bookmark to Memories"
                  onClick={saveMemory}
                  disabled={savingMemory}
                >
                  {savingMemory ? (
                    <Loader2 size={14} style={{ animation: "spin-slow 1s linear infinite" }} />
                  ) : (
                    <BookmarkPlus size={14} />
                  )}
                </button>
              </div>
            </div>

            {/* Progress bar container */}
            <div style={{ marginBottom: 16 }}>
              <div
                className="progress-bar"
                style={{
                  height: 5,
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: 2.5,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  overflow: "visible",
                }}
                onClick={seekTo}
                id="player-progress"
                onMouseEnter={(e) => { e.currentTarget.style.height = "7px"; }}
                onMouseLeave={(e) => { e.currentTarget.style.height = "5px"; }}
              >
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(progress * 100, 100)}%`,
                    borderRadius: 2.5,
                    position: "relative",
                  }}
                >
                  {/* Slider Thumb knob on hover */}
                  <div
                    style={{
                      position: "absolute",
                      right: -5,
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: "#ffffff",
                      boxShadow: "0 0 10px rgba(139,92,246,0.8)",
                    }}
                  />
                </div>
              </div>
              
              {/* Playback time labels */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.75rem",
                  color: "var(--color-text-secondary)",
                  marginTop: 8,
                  fontWeight: 500,
                }}
              >
                <span>{formatMs(localPosition)}</span>
                <span>{formatMs(song.duration_ms)}</span>
              </div>
            </div>
          </>
        ) : (
          <div
            style={{
              padding: "24px",
              textAlign: "center",
              color: "var(--color-text-secondary)",
              fontSize: "0.85rem",
              background: "rgba(255,255,255,0.02)",
              borderRadius: "var(--radius-lg)",
              border: "1px dashed var(--color-border)",
              marginBottom: 20,
            }}
          >
            🎵 No song playing. Search YouTube and add one to the queue to start!
          </div>
        )}

        {/* Playback Controls Row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Play/Pause & Skip buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              id="player-toggle"
              className="btn btn-primary"
              style={{
                width: 48,
                height: 48,
                padding: 0,
                borderRadius: "50%",
                boxShadow: "0 6px 20px rgba(139, 92, 246, 0.4)",
              }}
              onClick={togglePlay}
              disabled={!song}
            >
              {isPlaying ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" style={{ marginLeft: 3 }} />
              )}
            </button>
            
            <button
              id="player-skip"
              className="btn btn-icon"
              style={{ width: 38, height: 38, borderRadius: "50%" }}
              onClick={skip}
              disabled={queue.length === 0}
              title="Skip to next song"
            >
              <SkipForward size={14} />
            </button>
          </div>

          {/* Volume controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              id="player-mute"
              className="btn btn-icon"
              style={{ width: 34, height: 34, borderRadius: "50%" }}
              onClick={() => setMuted((m) => !m)}
              title={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(Number(e.target.value));
              }}
              style={{
                width: 80,
                height: 4,
                borderRadius: 2,
                appearance: "none",
                WebkitAppearance: "none",
                background: "rgba(255,255,255,0.1)",
                outline: "none",
                accentColor: "var(--color-violet-500)",
                cursor: "pointer",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
