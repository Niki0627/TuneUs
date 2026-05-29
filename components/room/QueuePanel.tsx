"use client";

import { useState, useEffect } from "react";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { createClient } from "@/lib/supabase/client";
import { Room, Profile, Song } from "@/types";
import { searchYouTube, getVideoDurations, buildSong, getVideoDetails, extractYouTubeId } from "@/lib/youtube/client";
import { Plus, ThumbsUp, ThumbsDown, X, Search, Loader2, Music2, Play, Sparkles, ListMusic } from "lucide-react";
import { toast } from "sonner";

const STATIC_RECOMMENDATIONS = [
  {
    videoId: "h5D3LE1a86Y",
    title: "Golden Hour",
    channelTitle: "JVKE",
    thumbnail: "https://img.youtube.com/vi/h5D3LE1a86Y/hqdefault.jpg",
    durationMs: 209000,
  },
  {
    videoId: "yKNxeF4Kxyc",
    title: "Yellow",
    channelTitle: "Coldplay",
    thumbnail: "https://img.youtube.com/vi/yKNxeF4Kxyc/hqdefault.jpg",
    durationMs: 266000,
  },
  {
    videoId: "GDlLqyUee3k",
    title: "Lover",
    channelTitle: "Taylor Swift",
    thumbnail: "https://img.youtube.com/vi/GDlLqyUee3k/hqdefault.jpg",
    durationMs: 221000,
  },
  {
    videoId: "viIMfRQQ144",
    title: "Ocean Eyes",
    channelTitle: "Billie Eilish",
    thumbnail: "https://img.youtube.com/vi/viIMfRQQ144/hqdefault.jpg",
    durationMs: 200000,
  },
  {
    videoId: "u3y12sNqQpQ",
    title: "Die For You",
    channelTitle: "The Weeknd",
    thumbnail: "https://img.youtube.com/vi/u3y12sNqQpQ/hqdefault.jpg",
    durationMs: 251000,
  }
];

export default function QueuePanel({ room, currentUser }: { room: Room; currentUser: Profile }) {
  const supabase = createClient();
  const { queue, setQueue, roomState, setRoomState, autoplay, setAutoplay } = usePlayerStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recPool, setRecPool] = useState<any[]>([]);
  const [recLoading, setRecLoading] = useState(false);

  // Layout states matching image
  const [activeTab, setActiveTab] = useState<"queue" | "upnext" | "history">("queue");
  const [showSearch, setShowSearch] = useState(false);

  // Fetch recommendations based on current song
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
          setRecPool([]);
        } catch (err) {
          console.error("Failed to load default recommendations, using static fallback:", err);
          if (active) {
            setRecommendations(STATIC_RECOMMENDATIONS);
            setRecPool([]);
          }
        }
        setRecLoading(false);
        return;
      }

      setRecLoading(true);
      try {
        const query = `${roomState.current_song.artist} official audio`;
        const res = await searchYouTube(query, 15);
        if (!active) return;
        
        const filtered = res.filter(
          r => r.videoId !== roomState.current_song?.id && !queue.some(q => q.song.id === r.videoId)
        );

        const activeRecs = filtered.slice(0, 5);
        const pool = filtered.slice(5);

        const durations = await getVideoDurations(activeRecs.map(r => r.videoId));
        const withDuration = activeRecs.map(r => ({
          ...r,
          durationMs: durations[r.videoId] ?? 180000
        }));
        
        setRecommendations(withDuration);
        setRecPool(pool);
      } catch (err) {
        console.error("Failed to load recommendations, using static fallback:", err);
        if (active) {
          setRecommendations(STATIC_RECOMMENDATIONS);
          setRecPool([]);
        }
      }
      setRecLoading(false);
    };

    fetchRecs();
    return () => {
      active = false;
    };
  }, [roomState?.current_song?.id]);

  // Real-time search as user types with a 400ms debounce
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearchLoading(true);
      setSearchError(null);
      try {
        const ytId = extractYouTubeId(searchQuery);
        if (ytId) {
          try {
            const durations = await getVideoDurations([ytId]);
            const durationMs = durations[ytId] ?? 0;
            const snippet = await getVideoDetails(ytId);
            const songItem = {
              videoId: ytId,
              title: snippet?.title ?? "Pasted YouTube Video",
              channelTitle: snippet?.channelTitle ?? "YouTube Link",
              thumbnail: snippet?.thumbnail ?? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
              durationMs
            };
            setSearchResults([songItem]);
            setSearchLoading(false);
            return;
          } catch (urlErr) {
            const songItem = {
              videoId: ytId,
              title: "Pasted YouTube Video",
              channelTitle: "YouTube Link",
              thumbnail: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
              durationMs: 0
            };
            setSearchResults([songItem]);
            setSearchLoading(false);
            return;
          }
        }

        const res = await searchYouTube(searchQuery, 8);
        const durations = await getVideoDurations(res.map((r) => r.videoId));
        const withDuration = res.map((r) => ({ ...r, durationMs: durations[r.videoId] ?? 0 }));
        setSearchResults(withDuration);
      } catch (e: any) {
        console.error("Search failed:", e);
        if (e?.message?.includes("429")) {
          setSearchError("YouTube Search Limit Reached (429). Paste a direct YouTube link to play any song!");
        } else {
          setSearchError("Failed to search YouTube. Direct YouTube URLs are still supported!");
        }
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
    setSearchQuery("");
    setShowSearch(false);
  }

  async function replenishRecommendation(addedId: string) {
    let updatedRecommendations = recommendations.filter(r => r.videoId !== addedId);
    
    const candidate = recPool.find(
      (item) =>
        item.videoId !== addedId &&
        !updatedRecommendations.some((r) => r.videoId === item.videoId) &&
        !queue.some((q) => q.song.id === item.videoId) &&
        item.videoId !== roomState?.current_song?.id
    );

    if (candidate) {
      setRecPool((prev) => prev.filter((p) => p.videoId !== candidate.videoId));
      
      try {
        const durations = await getVideoDurations([candidate.videoId]);
        const withDuration = {
          ...candidate,
          durationMs: durations[candidate.videoId] ?? 180000,
        };
        setRecommendations([...updatedRecommendations, withDuration]);
      } catch (err) {
        console.error("Failed to replenish recommendation:", err);
        setRecommendations(updatedRecommendations);
      }
    } else {
      setRecommendations(updatedRecommendations);
      
      if (roomState?.current_song) {
        try {
          const query = `${roomState.current_song.artist} official audio`;
          const res = await searchYouTube(query, 12);
          const filtered = res.filter(
            (r) =>
              r.videoId !== roomState.current_song?.id &&
              !queue.some((q) => q.song.id === r.videoId) &&
              !updatedRecommendations.some((rec) => rec.videoId === r.videoId)
          );
          
          if (filtered.length > 0) {
            const nextCandidate = filtered[0];
            const durations = await getVideoDurations([nextCandidate.videoId]);
            const withDuration = {
              ...nextCandidate,
              durationMs: durations[nextCandidate.videoId] ?? 180000,
            };
            setRecommendations([...updatedRecommendations, withDuration]);
            setRecPool(filtered.slice(1));
          }
        } catch (err) {
          console.error("Failed to fetch fresh recommendations pool:", err);
        }
      }
    }
  }

  async function playNext(result: any) {
    setAdding(result.videoId);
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
      const currentQueue = [...queue];
      const updatePromises = currentQueue.map(track => 
        supabase
          .from("queue_tracks")
          .update({ position: track.position + 1 })
          .eq("id", track.id)
      );
      await Promise.all(updatePromises);

      const { data } = await supabase
        .from("queue_tracks")
        .insert({ room_id: room.id, song, added_by: currentUser.id, position: 0, votes: 0 })
        .select("*, profile:profiles(*)")
        .single();
        
      if (data) {
        const updatedLocalQueue = [
          data,
          ...currentQueue.map(t => ({ ...t, position: t.position + 1 }))
        ];
        setQueue(updatedLocalQueue);
      }
    }

    toast.success(`"${song.title}" will play next! ⏭️`);
    setAdding(null);
    setSearchQuery("");
    setShowSearch(false);
  }

  async function playNextRecommended(result: any) {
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
      const currentQueue = [...queue];
      const updatePromises = currentQueue.map(track => 
        supabase
          .from("queue_tracks")
          .update({ position: track.position + 1 })
          .eq("id", track.id)
      );
      await Promise.all(updatePromises);

      const { data } = await supabase
        .from("queue_tracks")
        .insert({ room_id: room.id, song, added_by: currentUser.id, position: 0, votes: 0 })
        .select("*, profile:profiles(*)")
        .single();
        
      if (data) {
        const updatedLocalQueue = [
          data,
          ...currentQueue.map(t => ({ ...t, position: t.position + 1 }))
        ];
        setQueue(updatedLocalQueue);
      }
    }

    await replenishRecommendation(result.videoId);
    toast.success(`"${song.title}" will play next! ⏭️`);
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

    await replenishRecommendation(result.videoId);
    toast.success(`Added "${song.title}" to queue 🎵`);
  }

  const formatMs = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const isCurrentSongPlaying = roomState?.is_playing ?? false;

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header Tabs */}
      <div
        style={{
          padding: "16px 20px 0",
          borderBottom: "1px solid var(--color-border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
          background: "rgba(10,10,15,0.2)"
        }}
      >
        <div style={{ display: "flex", gap: 24 }}>
          {["queue", "upnext", "history"].map((tab) => {
            const active = activeTab === tab;
            const labels = { queue: "Queue", upnext: "Up Next", history: "History" };
            return (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab as any);
                  setShowSearch(false);
                }}
                style={{
                  padding: "0 0 12px",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  color: active ? "#fff" : "var(--color-text-secondary)",
                  borderBottom: active ? "2px solid var(--color-pink-500)" : "2px solid transparent",
                  background: "transparent",
                  borderLeft: "none",
                  borderRight: "none",
                  borderTop: "none",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  outline: "none",
                }}
              >
                {labels[tab as keyof typeof labels]}
                {tab === "queue" && (
                  <span style={{ marginLeft: 6, fontSize: "0.72rem", color: "var(--color-pink-400)", background: "rgba(236,72,153,0.1)", padding: "1px 6px", borderRadius: "10px" }}>
                    {queue.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right side: Add song & Autoplay toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 12 }}>
          {/* Autoplay Toggle Indicator */}
          <button
            onClick={() => setAutoplay(!autoplay)}
            style={{
              padding: "4px 8px",
              fontSize: "0.7rem",
              borderRadius: "8px",
              background: autoplay ? "rgba(236, 72, 153, 0.1)" : "rgba(255,255,255,0.03)",
              border: autoplay ? "1px solid rgba(236, 72, 153, 0.3)" : "1px solid rgba(255,255,255,0.05)",
              color: autoplay ? "var(--color-pink-400)" : "var(--color-text-secondary)",
              display: "flex",
              alignItems: "center",
              gap: 4,
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            <Sparkles size={10} />
            <span>Autoplay: {autoplay ? "ON" : "OFF"}</span>
          </button>

          <button
            onClick={() => setShowSearch(!showSearch)}
            style={{
              background: showSearch ? "rgba(236,72,153,0.1)" : "rgba(255,255,255,0.05)",
              border: showSearch ? "1px solid rgba(236,72,153,0.3)" : "1px solid rgba(255,255,255,0.08)",
              color: showSearch ? "var(--color-pink-400)" : "#fff",
              padding: "4px 12px",
              borderRadius: "12px",
              fontSize: "0.75rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
              transition: "all 0.2s ease",
            }}
          >
            <Plus size={12} />
            Add song
          </button>
        </div>
      </div>

      {/* Collapsible Search Input Bar */}
      {showSearch && (
        <div style={{ padding: "12px 20px 8px", borderBottom: "1px solid var(--color-border)", flexShrink: 0, background: "rgba(0,0,0,0.1)" }}>
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-muted)" }} />
            <input
              className="input"
              style={{ paddingLeft: 38, height: 38, borderRadius: "20px" }}
              placeholder="Search YouTube..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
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
      )}

      {/* Body View */}
      {searchQuery ? (
        /* Real-Time Search Results View */
        <div style={{ flex: 1, overflowY: "auto" }} className="custom-scrollbar">
          <div style={{ padding: "12px 20px 4px", fontSize: "0.78rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
            SEARCH RESULTS
          </div>
          {searchError && (
            <div style={{ padding: "12px 20px", margin: "8px 20px", background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "var(--radius-md)", color: "#ef4444", fontSize: "0.8rem", lineHeight: 1.4 }}>
              {searchError}
            </div>
          )}
          {searchLoading ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 0" }}>
              <Loader2 size={18} className="animate-spin" color="var(--color-text-muted)" />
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
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: "6px 10px", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: 4 }}
                    onClick={() => playNext(r)}
                    disabled={adding === r.videoId}
                  >
                    Play Next
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ padding: "6px 10px", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: 4 }}
                    onClick={() => addSong(r)}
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
              </div>
            ))
          )}
        </div>
      ) : (
        /* Regular Tab View Contents */
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {activeTab === "queue" && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              {/* Table Headers */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "40px 3fr 2fr 80px 100px",
                  gap: 12,
                  padding: "10px 20px",
                  borderBottom: "1px solid var(--color-border)",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "var(--color-text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                <span>#</span>
                <span>Title</span>
                <span>Album</span>
                <span>Time</span>
                <span style={{ textAlign: "right" }}>Votes & Options</span>
              </div>

              {/* Tracks List */}
              <div style={{ flex: 1, overflowY: "auto", padding: "4px 0" }} className="custom-scrollbar">
                {/* Active Playing Row (prepended at top of list for premium player context) */}
                {roomState?.current_song && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "40px 3fr 2fr 80px 100px",
                      gap: 12,
                      alignItems: "center",
                      padding: "12px 20px",
                      borderBottom: "1px solid rgba(255,255,255,0.02)",
                      background: "rgba(236, 72, 153, 0.05)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center" }}>
                      {isCurrentSongPlaying ? (
                        <div className="waveform" style={{ height: 12, gap: 2 }}>
                          <div className="waveform-bar" style={{ width: 2, height: 12, background: "var(--color-pink-500)" }} />
                          <div className="waveform-bar" style={{ width: 2, height: 12, background: "var(--color-pink-500)" }} />
                          <div className="waveform-bar" style={{ width: 2, height: 12, background: "var(--color-pink-500)" }} />
                        </div>
                      ) : (
                        <Play size={11} fill="currentColor" color="var(--color-pink-500)" />
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                      <img
                        src={roomState.current_song.thumbnail}
                        alt={roomState.current_song.title}
                        style={{ width: 40, height: 30, borderRadius: 4, objectFit: "cover", flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--color-pink-400)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {roomState.current_song.title}
                        </div>
                        <div style={{ fontSize: "0.72rem", color: "var(--color-text-secondary)", marginTop: 2 }}>
                          {roomState.current_song.artist}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--color-text-secondary)" }}>Now Playing</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--color-text-secondary)" }}>
                      {formatMs(roomState.current_song.duration_ms)}
                    </div>
                    <div style={{ textAlign: "right", fontSize: "0.72rem", color: "var(--color-pink-400)", fontWeight: 600 }}>
                      Active ⚡
                    </div>
                  </div>
                )}

                {queue.length === 0 ? (
                  <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
                    Queue is empty. Click "+ Add song" to add tracks!
                  </div>
                ) : (
                  queue.map((track, i) => (
                    <div
                      key={track.id}
                      onClick={() => playSongNow(track)}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "40px 3fr 2fr 80px 100px",
                        gap: 12,
                        alignItems: "center",
                        padding: "12px 20px",
                        borderBottom: "1px solid rgba(255,255,255,0.02)",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                      className="hover:bg-[rgba(255,255,255,0.02)]"
                    >
                      <div style={{ color: "var(--color-text-secondary)", fontSize: "0.75rem" }}>{i + 1}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                        <img
                          src={track.song.thumbnail}
                          alt={track.song.title}
                          style={{ width: 40, height: 30, borderRadius: 4, objectFit: "cover", flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 500, fontSize: "0.82rem", color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {track.song.title}
                          </div>
                          <div style={{ fontSize: "0.72rem", color: "var(--color-text-secondary)", marginTop: 2 }}>
                            {track.song.artist}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--color-text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        Official Audio
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--color-text-secondary)" }}>
                        {formatMs(track.song.duration_ms || 180000)}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6 }} onClick={(e) => e.stopPropagation()}>
                        <button
                          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", padding: 4 }}
                          onClick={() => vote(track.id, 1)}
                        >
                          <ThumbsUp size={11} />
                        </button>
                        <span style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)", minWidth: 10, textAlign: "center" }}>
                          {track.votes}
                        </span>
                        <button
                          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", padding: 4 }}
                          onClick={() => vote(track.id, -1)}
                        >
                          <ThumbsDown size={11} />
                        </button>
                        <button
                          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", padding: 4, marginLeft: 4 }}
                          onClick={() => removeTrack(track.id)}
                        >
                          <X size={11} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "upnext" && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "16px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                <Sparkles size={13} color="var(--color-pink-400)" />
                <span style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--color-text-primary)" }}>Endless Recommendations (Based on Playing Artist)</span>
              </div>
              
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }} className="custom-scrollbar">
                {recLoading ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 0" }}>
                    <Loader2 size={18} className="animate-spin" color="var(--color-text-muted)" />
                  </div>
                ) : recommendations.length === 0 ? (
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", textAlign: "center", padding: "16px 0" }}>
                    No suggestions at the moment
                  </div>
                ) : (
                  recommendations.map((rec) => (
                    <div
                      key={rec.videoId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "8px 12px",
                        borderRadius: "var(--radius-md)",
                        background: "rgba(255, 255, 255, 0.015)",
                        border: "1px solid rgba(255,255,255,0.02)",
                      }}
                    >
                      <img
                        src={rec.thumbnail}
                        alt={rec.title}
                        style={{ width: 44, height: 33, borderRadius: 4, objectFit: "cover", flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: "0.82rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "#f1f0ff" }}>
                          {rec.title}
                        </div>
                        <div style={{ color: "var(--color-text-muted)", fontSize: "0.72rem", marginTop: 2 }}>{rec.channelTitle}</div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }} onClick={(e) => e.stopPropagation()}>
                        <button
                          className="btn btn-icon"
                          style={{ width: 26, height: 26, borderRadius: "50%", padding: 0 }}
                          onClick={() => playNextRecommended(rec)}
                          title="Play Next"
                        >
                          <ListMusic size={11} />
                        </button>
                        <button
                          className="btn btn-icon"
                          style={{ width: 26, height: 26, borderRadius: "50%", padding: 0 }}
                          onClick={() => addRecommendedSong(rec)}
                          title="Add to queue"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "16px 20px" }}>
              <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginBottom: 12 }}>
                Songs played previously in this session
              </div>
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }} className="custom-scrollbar">
                {/* Mock History Elements */}
                {[
                  { title: "Until I Found You", artist: "Stephen Sanchez", duration: "4:01", requester: "Priya" },
                  { title: "Perfect", artist: "Ed Sheeran", duration: "4:23", requester: "Arun" },
                  { title: "Golden Hour", artist: "JVKE", duration: "3:29", requester: "Priya" },
                ].map((item, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "8px 12px",
                      borderRadius: "var(--radius-md)",
                      background: "rgba(255, 255, 255, 0.01)",
                      border: "1px solid rgba(255,255,255,0.01)",
                      opacity: 0.7,
                    }}
                  >
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>{i + 1}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "0.82rem", fontWeight: 500, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", marginTop: 2 }}>{item.artist}</div>
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                      {item.duration}
                    </div>
                    <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", border: "1px solid rgba(255,255,255,0.05)", padding: "2px 6px", borderRadius: "8px" }}>
                      Requested by {item.requester}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
