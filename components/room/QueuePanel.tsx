"use client";

import { useState, useEffect } from "react";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { createClient } from "@/lib/supabase/client";
import { Room, Profile, Song } from "@/types";
import { searchYouTube, getVideoDurations, buildSong } from "@/lib/youtube/client";
import { Plus, ThumbsUp, ThumbsDown, X, Search, Loader2, Music2, Play, Sparkles } from "lucide-react";
import { toast } from "sonner";

function SearchModal({
  room,
  currentUser,
  onClose,
}: {
  room: Room;
  currentUser: Profile;
  onClose: () => void;
}) {
  const supabase = createClient();
  const { queue, setQueue, roomState, setRoomState } = usePlayerStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await searchYouTube(query, 8);
      // Fetch durations
      const durations = await getVideoDurations(res.map((r) => r.videoId));
      const withDuration = res.map((r) => ({ ...r, durationMs: durations[r.videoId] ?? 0 }));
      setResults(withDuration);
    } catch (e: any) {
      toast.error("Search failed: " + e.message);
    }
    setLoading(false);
  }

  async function addSong(result: any) {
    setAdding(result.videoId);
    const song: Song = buildSong(result, result.durationMs);

    // If nothing playing, set as current song
    if (!roomState?.current_song) {
      await supabase.from("room_state").upsert({
        room_id: room.id,
        current_song: song,
        position_ms: 0,
        is_playing: false,
        updated_by: currentUser.id,
        updated_at: new Date().toISOString(),
      }, { onConflict: "room_id" });
      setRoomState({
        room_id: room.id,
        current_song: song,
        position_ms: 0,
        is_playing: false,
        updated_by: currentUser.id,
        updated_at: new Date().toISOString(),
      });
    } else {
      // Add to queue
      const position = queue.length;
      const { data } = await supabase
        .from("queue_tracks")
        .insert({ room_id: room.id, song, added_by: currentUser.id, position, votes: 0 })
        .select("*, profile:profiles(*)")
        .single();
      if (data) setQueue([...queue, data]);
    }

    toast.success(`Added "${song.title}" 🎵`);
    setAdding(null);
    onClose();
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.8)",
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
        style={{ width: "100%", maxWidth: 520, maxHeight: "80vh", display: "flex", flexDirection: "column", animation: "fade-up 0.25s ease" }}
      >
        <div style={{ padding: "20px 20px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--color-border)" }}>
          <h3>Add Song</h3>
          <button className="btn btn-icon" onClick={onClose}><X size={16} /></button>
        </div>

        <div style={{ padding: 16, borderBottom: "1px solid var(--color-border)" }}>
          <form onSubmit={search} style={{ display: "flex", gap: 8 }}>
            <input
              id="song-search-input"
              className="input"
              placeholder="Search for a song, artist, or album…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
            <button
              id="song-search-btn"
              type="submit"
              className="btn btn-primary"
              style={{ padding: "0 16px", flexShrink: 0 }}
              disabled={loading}
            >
              {loading ? <Loader2 size={16} style={{ animation: "spin-slow 1s linear infinite" }} /> : <Search size={16} />}
            </button>
          </form>

          {/* Quick recommendations */}
          <div style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", fontWeight: 500 }}>Suggestions:</span>
            {["JVKE Golden Hour", "Taylor Swift Lover", "Coldplay Yellow", "Lofi Chill Beats"].map((term) => (
              <button
                key={term}
                type="button"
                className="badge badge-violet"
                style={{
                  cursor: "pointer",
                  border: "1px solid var(--color-border)",
                  textTransform: "none",
                  fontSize: "0.7rem",
                  padding: "3px 8px",
                  fontWeight: 500,
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "var(--color-violet-400)";
                  e.currentTarget.style.background = "rgba(139,92,246,0.25)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.3)";
                  e.currentTarget.style.background = "rgba(139,92,246,0.15)";
                }}
                onClick={() => {
                  setQuery(term);
                  // Trigger search submission immediately
                  setTimeout(() => {
                    const btn = document.getElementById("song-search-btn");
                    btn?.click();
                  }, 50);
                }}
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        <div style={{ overflowY: "auto", flex: 1 }}>
          {results.length === 0 && !loading && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
              Search YouTube to find any song 🎵
            </div>
          )}
          {results.map((r) => (
            <div
              key={r.videoId}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 16px",
                borderBottom: "1px solid var(--color-border)",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-surface-2)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "")}
            >
              <img
                src={r.thumbnail}
                alt={r.title}
                className="song-thumbnail"
                style={{ width: 48, height: 36, borderRadius: 6, flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: "0.875rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {r.title}
                </div>
                <div style={{ color: "var(--color-text-muted)", fontSize: "0.78rem" }}>{r.channelTitle}</div>
              </div>
              <button
                className="btn btn-primary"
                style={{ padding: "6px 12px", fontSize: "0.78rem", flexShrink: 0 }}
                onClick={() => addSong(r)}
                disabled={!!adding}
              >
                {adding === r.videoId
                  ? <Loader2 size={12} style={{ animation: "spin-slow 1s linear infinite" }} />
                  : <Plus size={12} />}
                Add
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function QueueItem({
  track,
  index,
  onPlay,
  onVote,
  onRemove,
}: {
  track: any;
  index: number;
  onPlay: () => void;
  onVote: (delta: 1 | -1) => void;
  onRemove: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onPlay}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 20px",
        borderBottom: "1px solid var(--color-border)",
        background: hovered ? "rgba(255, 255, 255, 0.04)" : "transparent",
        cursor: "pointer",
        transition: "background 0.2s ease",
      }}
    >
      <div style={{ width: 16, display: "flex", justifyContent: "center", alignItems: "center", flexShrink: 0 }}>
        {hovered ? (
          <Play size={11} fill="currentColor" color="var(--color-violet-400)" />
        ) : (
          <span style={{ color: "var(--color-text-muted)", fontSize: "0.75rem" }}>
            {index + 1}
          </span>
        )}
      </div>
      <img
        src={track.song.thumbnail}
        alt={track.song.title}
        className="song-thumbnail"
        style={{ width: 44, height: 33, borderRadius: 6, flexShrink: 0 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontWeight: 600,
            fontSize: "0.82rem",
            color: hovered ? "var(--color-violet-300)" : "#ffffff",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            transition: "color 0.2s ease",
          }}
        >
          {track.song.title}
        </div>
        <div style={{ color: "var(--color-text-muted)", fontSize: "0.72rem", marginTop: 2 }}>
          Added by {track.profile?.username ?? "someone"}
        </div>
      </div>
      {/* Votes */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }} onClick={(e) => e.stopPropagation()}>
        <button
          className="btn btn-icon"
          style={{ width: 26, height: 26, borderRadius: 6 }}
          onClick={() => onVote(1)}
          title="Upvote"
        >
          <ThumbsUp size={11} />
        </button>
        <span
          style={{
            fontSize: "0.78rem",
            color: track.votes > 0 ? "var(--color-pink-400)" : track.votes < 0 ? "#f87171" : "var(--color-text-muted)",
            minWidth: 16,
            textAlign: "center",
            fontWeight: 600,
          }}
        >
          {track.votes}
        </span>
        <button
          className="btn btn-icon"
          style={{ width: 26, height: 26, borderRadius: 6 }}
          onClick={() => onVote(-1)}
          title="Downvote"
        >
          <ThumbsDown size={11} />
        </button>
      </div>
      <button
        className="btn btn-icon"
        style={{ width: 26, height: 26, borderRadius: 6 }}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        title="Remove"
      >
        <X size={11} />
      </button>
    </div>
  );
}

export default function QueuePanel({ room, currentUser }: { room: Room; currentUser: Profile }) {
  const supabase = createClient();
  const { queue, setQueue, roomState, setRoomState } = usePlayerStore();
  const [showSearch, setShowSearch] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recLoading, setRecLoading] = useState(false);

  // Fetch recommendations based on current song
  useEffect(() => {
    let active = true;
    const fetchRecs = async () => {
      if (!roomState?.current_song) {
        const defaultQueries = ["JVKE Golden Hour", "Coldplay Yellow", "Taylor Swift Lover", "Billie Eilish Ocean Eyes"];
        setRecLoading(true);
        try {
          const shuffled = [...defaultQueries].sort(() => 0.5 - Math.random()).slice(0, 3);
          const results = await Promise.all(
            shuffled.map(q => searchYouTube(q, 1))
          );
          if (!active) return;
          const flatResults = results.map(r => r[0]).filter(Boolean);
          const durations = await getVideoDurations(flatResults.map(r => r.videoId));
          const withDuration = flatResults.map(r => ({
            ...r,
            durationMs: durations[r.videoId] ?? 180000
          }));
          setRecommendations(withDuration);
        } catch (err) {
          console.error("Failed to load default recommendations:", err);
        }
        setRecLoading(false);
        return;
      }

      setRecLoading(true);
      try {
        const query = `${roomState.current_song.artist} official audio`;
        const res = await searchYouTube(query, 6);
        if (!active) return;
        
        const filtered = res
          .filter(r => r.videoId !== roomState.current_song?.id && !queue.some(q => q.song.id === r.videoId))
          .slice(0, 3);

        const durations = await getVideoDurations(filtered.map(r => r.videoId));
        const withDuration = filtered.map(r => ({
          ...r,
          durationMs: durations[r.videoId] ?? 180000
        }));
        setRecommendations(withDuration);
      } catch (err) {
        console.error("Failed to load recommendations:", err);
      }
      setRecLoading(false);
    };

    fetchRecs();
    return () => {
      active = false;
    };
  }, [roomState?.current_song?.id, queue.length]);

  async function vote(trackId: string, delta: 1 | -1) {
    const track = queue.find((t) => t.id === trackId);
    if (!track) return;
    const newVotes = track.votes + delta;
    await supabase.from("queue_tracks").update({ votes: newVotes }).eq("id", trackId);
    setQueue(queue.map((t) => t.id === trackId ? { ...t, votes: newVotes } : t));
  }

  async function removeTrack(trackId: string) {
    await supabase.from("queue_tracks").delete().eq("id", trackId);
    setQueue(queue.filter((t) => t.id !== trackId));
  }

  async function playSongNow(track: any) {
    const newState = {
      room_id: room.id,
      current_song: track.song,
      position_ms: 0,
      is_playing: true,
      updated_by: currentUser.id,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("room_state")
      .upsert(newState, { onConflict: "room_id" });

    if (error) {
      toast.error("Failed to play song");
      return;
    }

    await supabase.from("queue_tracks").delete().eq("id", track.id);

    setRoomState(newState as any);
    setQueue(queue.filter((t) => t.id !== track.id));
    toast.success(`Playing "${track.song.title}" 🎶`);
  }

  async function addRecommendedSong(result: any) {
    const song: Song = buildSong(result, result.durationMs);

    if (!roomState?.current_song) {
      const newState = {
        room_id: room.id,
        current_song: song,
        position_ms: 0,
        is_playing: true,
        updated_by: currentUser.id,
        updated_at: new Date().toISOString(),
      };
      await supabase.from("room_state").upsert(newState, { onConflict: "room_id" });
      setRoomState(newState as any);
    } else {
      const position = queue.length;
      const { data } = await supabase
        .from("queue_tracks")
        .insert({ room_id: room.id, song, added_by: currentUser.id, position, votes: 0 })
        .select("*, profile:profiles(*)")
        .single();
      if (data) setQueue([...queue, data]);
    }

    setRecommendations(prev => prev.filter(r => r.videoId !== result.videoId));
    toast.success(`Added "${song.title}" to queue 🎵`);
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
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
          <Music2 size={15} color="var(--color-violet-400)" />
          <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>Queue</span>
          <span className="badge badge-violet" style={{ padding: "2px 8px" }}>{queue.length}</span>
        </div>
        <button
          id="queue-add-btn"
          className="btn btn-primary"
          style={{ padding: "6px 14px", fontSize: "0.8rem" }}
          onClick={() => setShowSearch(true)}
        >
          <Plus size={14} />
          Add Song
        </button>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }} className="custom-scrollbar">
        {queue.length === 0 ? (
          <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
            Queue is empty. Add the next song!
          </div>
        ) : (
          queue.map((track, i) => (
            <QueueItem
              key={track.id}
              track={track}
              index={i}
              onPlay={() => playSongNow(track)}
              onVote={(delta) => vote(track.id, delta)}
              onRemove={() => removeTrack(track.id)}
            />
          ))
        )}
      </div>

      {/* Recommended Tracks Section */}
      <div
        style={{
          borderTop: "1px solid var(--color-border)",
          background: "rgba(139, 92, 246, 0.02)",
          padding: "16px 20px 20px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
          <Sparkles size={13} color="var(--color-violet-400)" />
          <span style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--color-text-primary)" }}>Recommended for You</span>
        </div>

        {recLoading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "16px 0" }}>
            <Loader2 size={16} className="animate-spin" color="var(--color-text-muted)" />
          </div>
        ) : recommendations.length === 0 ? (
          <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", textAlign: "center", padding: "8px 0" }}>
            No recommendations at the moment
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recommendations.map((rec) => (
              <div
                key={rec.videoId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "6px 8px",
                  borderRadius: "var(--radius-md)",
                  background: "rgba(255, 255, 255, 0.01)",
                  border: "1px solid rgba(255,255,255,0.02)",
                  transition: "background 0.2s ease",
                }}
              >
                <img
                  src={rec.thumbnail}
                  alt={rec.title}
                  style={{ width: 36, height: 27, borderRadius: 4, objectFit: "cover", flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 500,
                      fontSize: "0.78rem",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      color: "#f1f0ff",
                    }}
                  >
                    {rec.title}
                  </div>
                  <div style={{ color: "var(--color-text-muted)", fontSize: "0.7rem", marginTop: 1 }}>
                    {rec.channelTitle}
                  </div>
                </div>
                <button
                  className="btn btn-icon"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 0,
                  }}
                  onClick={() => addRecommendedSong(rec)}
                  title="Add to queue"
                >
                  <Plus size={11} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showSearch && <SearchModal room={room} currentUser={currentUser} onClose={() => setShowSearch(false)} />}
    </div>
  );
}
