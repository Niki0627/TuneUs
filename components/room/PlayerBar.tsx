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
    if (window.YT) { initPlayer(); return; }
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
    window.onYouTubeIframeAPIReady = initPlayer;
  }, []);

  function initPlayer() {
    if (!iframeRef.current) return;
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
    isSyncing.current = true;

    const player = playerRef.current;
    const song = roomState.current_song;

    if (!song) {
      player.stopVideo?.();
      isSyncing.current = false;
      return;
    }

    const currentVideoId = player.getVideoData?.()?.video_id;
    const targetPositionSec = (roomState.position_ms + (Date.now() - new Date(roomState.updated_at).getTime())) / 1000;

    if (currentVideoId !== song.id) {
      // Load new video
      if (roomState.is_playing) {
        player.loadVideoById({ videoId: song.id, startSeconds: targetPositionSec });
      } else {
        player.cueVideoById({ videoId: song.id, startSeconds: targetPositionSec });
      }
    } else {
      // Same video — just seek + play/pause
      player.seekTo(targetPositionSec, true);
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
    playerRef.current.setVolume(muted ? 0 : volume);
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
    const elapsed = isPlaying ? Date.now() - new Date(roomState.updated_at).getTime() : 0;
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
        background: "var(--color-surface)",
        borderBottom: "1px solid var(--color-border)",
        padding: "20px 24px",
        flexShrink: 0,
      }}
    >
      {/* Hidden YouTube player */}
      <div ref={iframeRef} style={{ display: "none" }} />

      {/* Song info */}
      {song ? (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
            <div style={{ position: "relative" }}>
              <img
                src={song.thumbnail}
                alt={song.title}
                className="song-thumbnail"
                style={{ width: 64, height: 64 }}
              />
              {isPlaying && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "rgba(0,0,0,0.4)",
                    borderRadius: "var(--radius-md)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div className="waveform">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="waveform-bar" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: "1rem", marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {song.title}
              </div>
              <div style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>{song.artist}</div>
            </div>
            <button
              id="player-save-memory"
              className="btn btn-icon"
              title="Save as memory"
              onClick={saveMemory}
              disabled={savingMemory}
            >
              {savingMemory ? <Loader2 size={15} style={{ animation: "spin-slow 1s linear infinite" }} /> : <BookmarkPlus size={15} />}
            </button>
          </div>

          {/* Progress bar */}
          <div
            className="progress-bar"
            style={{ marginBottom: 16, cursor: "pointer" }}
            onClick={seekTo}
            id="player-progress"
          >
            <div className="progress-fill" style={{ width: `${Math.min(progress * 100, 100)}%` }} />
          </div>

          {/* Time */}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: 16 }}>
            <span>{formatMs(localPosition)}</span>
            <span>{formatMs(song.duration_ms)}</span>
          </div>
        </>
      ) : (
        <div
          style={{
            padding: "20px",
            textAlign: "center",
            color: "var(--color-text-muted)",
            fontSize: "0.875rem",
            marginBottom: 16,
          }}
        >
          No song playing. Add one from the queue ↓
        </div>
      )}

      {/* Controls */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            id="player-toggle"
            className="btn btn-primary"
            style={{ width: 44, height: 44, padding: 0, borderRadius: "50%" }}
            onClick={togglePlay}
            disabled={!song}
          >
            {isPlaying
              ? <Pause size={18} fill="currentColor" />
              : <Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />}
          </button>
          <button
            id="player-skip"
            className="btn btn-icon"
            onClick={skip}
            disabled={queue.length === 0}
            title="Skip"
          >
            <SkipForward size={16} />
          </button>
        </div>

        {/* Volume */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            id="player-mute"
            className="btn btn-icon"
            style={{ width: 32, height: 32 }}
            onClick={() => setMuted((m) => !m)}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => { setMuted(false); setVolume(Number(e.target.value)); }}
            style={{ width: 80, accentColor: "var(--color-violet-500)" }}
          />
        </div>
      </div>
    </div>
  );
}
