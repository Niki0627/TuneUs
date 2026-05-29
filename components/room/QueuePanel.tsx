"use client";

import { useState, useEffect } from "react";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { createClient } from "@/lib/supabase/client";
import { Room, Profile, Song } from "@/types";
import { searchYouTube, getVideoDurations, buildSong } from "@/lib/youtube/client";
import { Plus, ThumbsUp, ThumbsDown, X, Search, Loader2, Music2, Play, Sparkles } from "lucide-react";
import { toast } from "sonner";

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
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recLoading, setRecLoading] = useState(false);

  // Fetch recommendations based on current song (Limit is now 5!)
  useEffect(() => {
    let active = true;
    const fetchRecs = async () => {
      if (!roomState?.current_song) {
        const defaultQueries = ["JVKE Golden Hour", "Coldplay Yellow", "Taylor Swift Lover", "Billie Eilish Ocean Eyes", "The Weeknd Die For You"];
        setRecLoading(true);
        try {
          const shuffled = [...defaultQueries].sort(() => 0.5 - Math.random()).slice(0, 5);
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
        const res = await searchYouTube(query, 10);
        if (!active) return;
        
        const filtered = res
          .filter(r => r.videoId !== roomState.current_song?.id && !queue.some(q => q.song.id === r.videoId))
          .slice(0, 5);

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

  // Real-time search as user types with a 400ms debounce
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await searchYouTube(searchQuery, 8);
        const durations = await getVideoDurations(res.map((r) => r.videoId));
        const withDuration = res.map((r) => ({ ...r, durationMs: durations[r.videoId] ?? 0 }));
        setSearchResults(withDuration);
      } catch (e: any) {
        console.error("Search failed:", e);
      }
      setSearchLoading(false);
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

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

  async function addSong(result: any) {
    setAdding(result.videoId);
    const song: Song = buildSong(result, result.durationMs);

    // If nothing playing, set as current song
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

    toast.success(`Added "${song.title}" 🎵`);
    setAdding(null);
    setSearchQuery(""); // Clear query to return back to active queue view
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
      </div>

      {/* Integrated Search Bar at the Top */}
      <div style={{ padding: "12px 20px 8px", borderBottom: "1px solid var(--color-border)", flexShrink: 0 }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-muted)" }} />
          <input
            className="input"
            style={{ paddingLeft: 38, height: 38 }}
            placeholder="Type to search YouTube and add songs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              style={{
                position: "absolute",
                right: 12,
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                color: "var(--color-text-muted)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Suggestions Row */}
      {!searchQuery && (
        <div style={{ padding: "8px 20px", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid var(--color-border)", flexShrink: 0 }}>
          <span style={{ fontSize: "0.68rem", color: "var(--color-text-muted)", fontWeight: 500 }}>Suggestions:</span>
          {["JVKE Golden Hour", "Taylor Swift Lover", "Coldplay Yellow", "Lofi Chill Beats"].map((term) => (
            <button
              key={term}
              className="badge badge-violet"
              style={{
                cursor: "pointer",
                border: "1px solid var(--color-border)",
                textTransform: "none",
                fontSize: "0.68rem",
                padding: "2px 6px",
                fontWeight: 500,
              }}
              onClick={() => setSearchQuery(term)}
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* Body View */}
      {searchQuery ? (
        /* Real-Time Search Results View */
        <div style={{ flex: 1, overflowY: "auto" }} className="custom-scrollbar">
          <div style={{ padding: "12px 20px 4px", fontSize: "0.78rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
            SEARCH RESULTS
          </div>
          {searchLoading ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 0" }}>
              <Loader2 size={18} className="animate-spin" color="var(--color-text-muted)" style={{ margin: "0 auto" }} />
            </div>
          ) : searchResults.length === 0 ? (
            <div style={{ padding: 32, textAlign: "center", color: "var(--color-text-muted)", fontSize: "0.85rem" }}>
              No results found for "{searchQuery}"
            </div>
          ) : (
            searchResults.map((r) => (
              <div
                key={r.videoId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 20px",
                  borderBottom: "1px solid var(--color-border)",
                  transition: "background 0.15s",
                  cursor: "pointer",
                }}
                onClick={() => addSong(r)}
                className="hover:bg-[rgba(255,255,255,0.04)]"
              >
                <img
                  src={r.thumbnail}
                  alt={r.title}
                  className="song-thumbnail"
                  style={{ width: 44, height: 33, borderRadius: 6, flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: "0.82rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "#f1f0ff" }}>
                    {r.title}
                  </div>
                  <div style={{ color: "var(--color-text-muted)", fontSize: "0.72rem", marginTop: 2 }}>{r.channelTitle}</div>
                </div>
                <button
                  className="btn btn-primary"
                  style={{ padding: "6px 10px", fontSize: "0.75rem", flexShrink: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    addSong(r);
                  }}
                  disabled={adding === r.videoId}
                >
                  {adding === r.videoId ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Plus size={11} />
                  )}
                  Add
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Regular Queue & Recommendation View */
        <>
          {/* Active Queue List */}
          <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }} className="custom-scrollbar">
            {queue.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
                Queue is empty. Add the next song above!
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

          {/* Curated Recommendations Section (Now 5 items!) */}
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
        </>
      )}
    </div>
  );
}
