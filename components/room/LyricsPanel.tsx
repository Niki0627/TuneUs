"use client";

import { useEffect, useRef, useState } from "react";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { fetchLyrics, LyricLine } from "@/lib/lyrics/client";
import { Music, Eye, EyeOff } from "lucide-react";

export default function LyricsPanel() {
  const { roomState, localPosition } = usePlayerStore();
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showLyrics, setShowLyrics] = useState(true);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  const song = roomState?.current_song;

  // Load lyrics when the song changes
  useEffect(() => {
    if (!song) {
      setLyrics([]);
      setActiveIndex(-1);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchLyrics(song.title, song.artist, song.duration_ms)
      .then((trackLyrics) => {
        if (!active) return;
        setLyrics(trackLyrics);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching lyrics:", err);
        if (!active) return;
        setLyrics([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [song?.id, song?.title, song?.artist]);

  // Update active index based on localPosition
  useEffect(() => {
    if (lyrics.length === 0) return;
    
    let currentActive = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (localPosition >= lyrics[i].time) {
        currentActive = i;
      } else {
        break;
      }
    }
    setActiveIndex(currentActive);
  }, [localPosition, lyrics]);

  // Smooth scroll active line to center of container
  useEffect(() => {
    if (activeLineRef.current && containerRef.current) {
      const activeEl = activeLineRef.current;
      const containerEl = containerRef.current;

      const activeTop = activeEl.offsetTop;
      const activeHeight = activeEl.offsetHeight;
      const containerHeight = containerEl.offsetHeight;

      containerEl.scrollTo({
        top: activeTop - containerHeight / 2 + activeHeight / 2,
        behavior: "smooth",
      });
    }
  }, [activeIndex]);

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
        <p style={{ fontSize: "0.85rem" }}>Select a song to display lyrics</p>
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
          <Music size={14} color="var(--color-violet-400)" />
          <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>Lyrics</span>
        </div>
        <button
          className="btn btn-icon"
          style={{ width: 28, height: 28 }}
          onClick={() => setShowLyrics(!showLyrics)}
          title={showLyrics ? "Hide Lyrics" : "Show Lyrics"}
        >
          {showLyrics ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>

      {/* Lyrics container */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "80px 24px", // Top and bottom padding for center-focused scrolling
          scrollBehavior: "smooth",
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
        className="custom-scrollbar"
      >
        {!showLyrics ? (
          <div
            style={{
              textAlign: "center",
              color: "var(--color-text-muted)",
              fontSize: "0.85rem",
              fontStyle: "italic",
            }}
          >
            Lyrics hidden. Tap the eye icon to show.
          </div>
        ) : loading ? (
          <div
            style={{
              textAlign: "center",
              color: "var(--color-text-muted)",
              fontSize: "0.85rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              padding: "40px 0",
            }}
          >
            <div
              style={{
                width: 24,
                height: 24,
                border: "2px solid rgba(139, 92, 246, 0.2)",
                borderTopColor: "var(--color-violet-400)",
                borderRadius: "50%",
              }}
              className="animate-spin"
            />
            <span>Fetching sync lyrics...</span>
          </div>
        ) : lyrics.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: "var(--color-text-muted)",
              fontSize: "0.85rem",
            }}
          >
            No lyrics found for this song.
          </div>
        ) : (
          lyrics.map((line, index) => {
            const isActive = index === activeIndex;
            const isPast = index < activeIndex;

            return (
              <div
                key={index}
                ref={isActive ? activeLineRef : null}
                style={{
                  fontSize: isActive ? "1.25rem" : "1rem",
                  fontWeight: isActive ? "700" : "500",
                  lineHeight: 1.5,
                  textAlign: "left",
                  transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                  color: isActive
                    ? "#ffffff"
                    : isPast
                    ? "rgba(255,255,255,0.25)"
                    : "rgba(255, 255, 255, 0.45)",
                  textShadow: isActive
                    ? "0 0 20px rgba(139, 92, 246, 0.6)"
                    : "none",
                  filter: isActive ? "none" : "blur(0.5px)",
                  cursor: "pointer",
                  padding: "6px 12px",
                  borderRadius: "var(--radius-md)",
                  background: isActive ? "rgba(139, 92, 246, 0.15)" : "transparent",
                  borderLeft: isActive
                    ? "3px solid var(--color-violet-500)"
                    : "3px solid transparent",
                }}
              >
                {line.text}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
