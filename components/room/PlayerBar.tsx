"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { createClient } from "@/lib/supabase/client";
import { Room, Profile, Song } from "@/types";
import {
  Play, Pause, SkipForward, Volume2, VolumeX, Heart, BookmarkPlus, Loader2, Shuffle, RotateCcw, SkipBack
} from "lucide-react";
import { toast } from "sonner";
import { searchYouTube, getVideoDurations, buildSong } from "@/lib/youtube/client";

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

const BACKUP_PLAYLIST: Song[] = [
  {
    id: "h5D3LE1a86Y",
    title: "Golden Hour",
    artist: "JVKE",
    thumbnail: "https://img.youtube.com/vi/h5D3LE1a86Y/hqdefault.jpg",
    duration_ms: 209000,
    source_url: "https://www.youtube.com/watch?v=h5D3LE1a86Y",
  },
  {
    id: "yKNxeF4Kxyc",
    title: "Yellow",
    artist: "Coldplay",
    thumbnail: "https://img.youtube.com/vi/yKNxeF4Kxyc/hqdefault.jpg",
    duration_ms: 266000,
    source_url: "https://www.youtube.com/watch?v=yKNxeF4Kxyc",
  },
  {
    id: "GDlLqyUee3k",
    title: "Lover",
    artist: "Taylor Swift",
    thumbnail: "https://img.youtube.com/vi/GDlLqyUee3k/hqdefault.jpg",
    duration_ms: 221000,
    source_url: "https://www.youtube.com/watch?v=GDlLqyUee3k",
  },
  {
    id: "viIMfRQQ144",
    title: "Ocean Eyes",
    artist: "Billie Eilish",
    thumbnail: "https://img.youtube.com/vi/viIMfRQQ144/hqdefault.jpg",
    duration_ms: 200000,
    source_url: "https://www.youtube.com/watch?v=viIMfRQQ144",
  },
  {
    id: "u3y12sNqQpQ",
    title: "Die For You",
    artist: "The Weeknd",
    thumbnail: "https://img.youtube.com/vi/u3y12sNqQpQ/hqdefault.jpg",
    duration_ms: 251000,
    source_url: "https://www.youtube.com/watch?v=u3y12sNqQpQ",
  }
];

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
  const { roomState, setRoomState, localPosition, setLocalPosition, playerReady, setPlayerReady, queue, setQueue, autoplay } = usePlayerStore();
  const playerRef = useRef<any>(null);
  const iframeRef = useRef<HTMLDivElement>(null);
  const tickerRef = useRef<any>(null);
  const isSyncing = useRef(false);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const [savingMemory, setSavingMemory] = useState(false);

  const song: Song | null = roomState?.current_song ?? null;
  const isPlaying = roomState?.is_playing ?? false;
  const [shuffleActive, setShuffleActive] = useState(false);
  const [repeatActive, setRepeatActive] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  const setPlaybackActions = usePlayerStore((s) => s.setPlaybackActions);

  useEffect(() => {
    setPlaybackActions({
      togglePlay,
      skip,
      seekTo: (ms: number) => {
        if (playerRef.current && typeof playerRef.current.seekTo === "function") {
          playerRef.current.seekTo(ms / 1000, true);
        }
        broadcastState({ position_ms: ms });
      }
    });
  }, [isPlaying, song, localPosition, queue, playerReady]);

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
    const currentAutoplay = usePlayerStore.getState().autoplay;
    if (queue.length === 0) {
      if (currentAutoplay && song) {
        toast.info("Queue ended. Autoplay selecting next song... 🪄");
        try {
          const query = `${song.artist} official audio`;
          const res = await searchYouTube(query, 10);
          const candidates = res.filter(r => r.videoId !== song.id);
          if (candidates.length > 0) {
            const nextCandidate = candidates[0];
            const durations = await getVideoDurations([nextCandidate.videoId]);
            const durationMs = durations[nextCandidate.videoId] ?? 180000;
            const nextSong = buildSong(nextCandidate, durationMs);
            await broadcastState({ current_song: nextSong, position_ms: 0, is_playing: true });
            toast.success(`Autoplay: Playing "${nextSong.title}" 🎶`);
            return;
          }
        } catch (err) {
          console.error("Autoplay failed:", err);
          // Fallback to static list
          const fallbackSong = BACKUP_PLAYLIST[Math.floor(Math.random() * BACKUP_PLAYLIST.length)];
          await broadcastState({ current_song: fallbackSong, position_ms: 0, is_playing: true });
          toast.success(`Autoplay Fallback: Playing "${fallbackSong.title}" 🎶`);
          return;
        }
      }
      return;
    }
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
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        height: 76,
        background: "rgba(10, 10, 15, 0.95)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid var(--color-border)",
        padding: "0 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        zIndex: 100,
        boxShadow: "0 -8px 32px rgba(0,0,0,0.5)",
      }}
    >
      {/* Hidden YouTube player */}
      <div ref={iframeRef} style={{ display: "none" }} />

      {/* Left side: Mini Album Cover & Metadata */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 180, maxWidth: 280 }}>
        {song ? (
          <>
            <img
              src={song.thumbnail}
              alt={song.title}
              style={{
                width: 40,
                height: 40,
                borderRadius: "var(--radius-sm)",
                objectFit: "cover",
                border: "1px solid rgba(255,255,255,0.05)",
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  color: "#fff",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {song.title}
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  color: "var(--color-text-secondary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  marginTop: 2,
                }}
              >
                {song.artist}
              </div>
            </div>
            <button
              onClick={() => setIsLiked(!isLiked)}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 4, display: "flex", alignItems: "center", marginLeft: 4 }}
            >
              <Heart size={13} fill={isLiked ? "var(--color-pink-500)" : "none"} color={isLiked ? "var(--color-pink-500)" : "var(--color-text-secondary)"} />
            </button>
          </>
        ) : (
          <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
            No song playing
          </div>
        )}
      </div>

      {/* Center side: Playback Controls & Progress */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flex: 1, maxWidth: 500, margin: "0 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            onClick={() => setShuffleActive(!shuffleActive)}
            style={{ background: "none", border: "none", cursor: "pointer", color: shuffleActive ? "var(--color-pink-400)" : "var(--color-text-muted)" }}
          >
            <Shuffle size={13} />
          </button>
          <button
            onClick={() => {
              if (playerRef.current && typeof playerRef.current.seekTo === "function") {
                playerRef.current.seekTo(0, true);
              }
              broadcastState({ position_ms: 0 });
            }}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)" }}
            disabled={!song}
          >
            <SkipBack size={13} />
          </button>
          <button
            onClick={togglePlay}
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "var(--color-pink-500)",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              boxShadow: "0 2px 8px rgba(236,72,153,0.3)",
            }}
            disabled={!song}
          >
            {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" style={{ marginLeft: 2 }} />}
          </button>
          <button
            onClick={skip}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)" }}
            disabled={queue.length === 0 && !(autoplay && song)}
          >
            <SkipForward size={13} />
          </button>
          <button
            onClick={() => setRepeatActive(!repeatActive)}
            style={{ background: "none", border: "none", cursor: "pointer", color: repeatActive ? "var(--color-pink-400)" : "var(--color-text-muted)" }}
          >
            <RotateCcw size={13} />
          </button>
        </div>

        {/* Progress row */}
        {song && (
          <div style={{ display: "flex", alignItems: "center", width: "100%", gap: 10 }}>
            <span style={{ fontSize: "0.68rem", color: "var(--color-text-secondary)", minWidth: 26, textAlign: "right" }}>{formatMs(localPosition)}</span>
            <div
              className="progress-bar"
              style={{
                height: 3,
                background: "rgba(255,255,255,0.06)",
                borderRadius: 1.5,
                cursor: "pointer",
                position: "relative",
                flex: 1,
              }}
              onClick={(e) => {
                if (!song.duration_ms) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                const ms = Math.floor(ratio * song.duration_ms);
                if (playerRef.current && typeof playerRef.current.seekTo === "function") {
                  playerRef.current.seekTo(ms / 1000, true);
                }
                broadcastState({ position_ms: ms });
              }}
            >
              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(progress * 100, 100)}%`,
                  background: "var(--color-pink-500)",
                  borderRadius: 1.5,
                }}
              />
            </div>
            <span style={{ fontSize: "0.68rem", color: "var(--color-text-secondary)", minWidth: 26 }}>{formatMs(song.duration_ms)}</span>
          </div>
        )}
      </div>

      {/* Right side: Volume & Extra options */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 160, justifyContent: "flex-end" }}>
        <button
          onClick={() => setMuted((m) => !m)}
          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)" }}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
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
            height: 3,
            borderRadius: 1.5,
            appearance: "none",
            WebkitAppearance: "none",
            background: "rgba(255,255,255,0.1)",
            outline: "none",
            accentColor: "var(--color-pink-500)",
            cursor: "pointer",
          }}
        />
        <button
          id="player-save-memory"
          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", padding: 4 }}
          onClick={saveMemory}
          disabled={savingMemory}
          title="Save Memory"
        >
          {savingMemory ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <BookmarkPlus size={14} />
          )}
        </button>
      </div>
    </div>
  );
}
