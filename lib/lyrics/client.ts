export interface LyricLine {
  time: number; // ms
  text: string;
}

// Pre-defined database for popular songs to make testing feel real and premium
const LYRICS_DATABASE: Record<string, LyricLine[]> = {
  "lofi": [
    { time: 0, text: "🎵 (Relaxing Lo-Fi Beats) 🎵" },
    { time: 5000, text: "Close your eyes, let the rhythm flow..." },
    { time: 12000, text: "Raindrops falling on the window pane..." },
    { time: 20000, text: "Just a quiet room, and a shared space..." },
    { time: 30000, text: "Time slows down when you are here..." },
    { time: 42000, text: "🎵 (Chill Instrumental Bridge) 🎵" },
    { time: 55000, text: "Letting go of all the worries today..." },
    { time: 68000, text: "We write our story in the melodies..." },
    { time: 80000, text: "🎵 (Outro fading away) 🎵" },
  ]
};

// Cleans up YouTube titles and channel names to get clean metadata for search engines
export function cleanMetadata(title: string, artist: string): { cleanTitle: string; cleanArtist: string } {
  let cleanTitle = title;
  let cleanArtist = artist;

  // Split by dash or pipe if present (e.g. "Artist - Title")
  if (title.includes(" - ")) {
    const parts = title.split(" - ");
    cleanArtist = parts[0].trim();
    cleanTitle = parts[1].trim();
  } else if (title.includes(" | ")) {
    const parts = title.split(" | ");
    cleanArtist = parts[0].trim();
    cleanTitle = parts[1].trim();
  }

  // Remove common YouTube suffixes and junk keywords
  const removePatterns = [
    /\(.*?\)/g,          // (Official Music Video, Lyrics, etc.)
    /\[.*?\]/g,          // [Official Audio, HD, etc.]
    /official/gi,
    /video/gi,
    /audio/gi,
    /lyric(s)?/gi,
    /music/gi,
    /hd/gi,
    /4k/gi,
    /ft\./gi,
    /feat\./gi,
    /featuring/gi,
    /vocal(s)?/gi,
    /cover/gi,
  ];

  removePatterns.forEach((pattern) => {
    cleanTitle = cleanTitle.replace(pattern, "");
    cleanArtist = cleanArtist.replace(pattern, "");
  });

  // Clean trailing spaces and double spaces
  cleanTitle = cleanTitle.replace(/\s+/g, " ").trim();
  cleanArtist = cleanArtist.replace(/\s+/g, " ").trim();

  // If the artist channel is e.g. "TaylorSwiftVEVO", clean it to "Taylor Swift"
  if (cleanArtist.toLowerCase().endsWith("vevo")) {
    cleanArtist = cleanArtist.substring(0, cleanArtist.length - 4);
  }
  
  // Insert spaces before capitals if the name is camelcase (e.g. "TaylorSwift" -> "Taylor Swift")
  cleanArtist = cleanArtist.replace(/([a-z])([A-Z])/g, '$1 $2');

  return { cleanTitle, cleanArtist };
}

// Convert LRC timestamp [04:32.10] to milliseconds
function parseLrc(lrcText: string): LyricLine[] {
  const lines = lrcText.split("\n");
  const result: LyricLine[] = [];
  const timeRegex = /\[(\d+):(\d+)(?:\.(\d+))?\]/;

  for (const line of lines) {
    const match = line.match(timeRegex);
    if (match) {
      const min = parseInt(match[1]);
      const sec = parseInt(match[2]);
      // handle fractional milliseconds
      const msStr = match[3] ? match[3].padEnd(3, "0").substring(0, 3) : "0";
      const ms = parseInt(msStr);
      
      const timeMs = (min * 60 + sec) * 1000 + ms;
      const text = line.replace(timeRegex, "").trim();
      
      // Skip empty lines or timing tag indicators
      if (text) {
        result.push({ time: timeMs, text });
      }
    }
  }

  return result.sort((a, b) => a.time - b.time);
}

// Distributes plain lyrics text evenly over the song duration
function parsePlainLyrics(plainLyrics: string, durationMs: number): LyricLine[] {
  const lines = plainLyrics
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.length > 0 && !line.startsWith("[")); // Skip section tags like [Chorus]
  
  if (lines.length === 0) return [];

  const duration = durationMs || 180000;
  const step = Math.floor(duration / lines.length);

  return lines.map((text, index) => ({
    time: index * step,
    text
  }));
}

// Local mock fallback for offline or unknown instrumental tracks
function getLocalFallbackLyrics(title: string, artist: string, durationMs: number): LyricLine[] {
  const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, "").trim();
  const lyricVerses = [
    `🎵 (Intro Instrumental - ${artist}) 🎵`,
    `Now listening to ${cleanTitle}...`,
    "Enjoy the rhythm and shared melodies...",
    "Staying connected, one song at a time...",
    `🎵 (Musical Bridge) 🎵`,
    "Every beat brings us a little closer...",
    "Saving this track as a shared memory...",
    "Sharing this vibe with you, staying together...",
    "No matter the distance, we are right here...",
    `🎵 (Outro Instrumental) 🎵`
  ];

  const duration = durationMs || 180000;
  const step = Math.floor(duration / lyricVerses.length);

  return lyricVerses.map((text, index) => ({
    time: index * step,
    text
  }));
}

// Main fetch function to retrieve real lyrics from LRCLIB
export async function fetchLyrics(title: string, artist: string, durationMs: number): Promise<LyricLine[]> {
  const normTitle = title.toLowerCase();
  
  // 1. Check local pre-defined database first
  for (const key of Object.keys(LYRICS_DATABASE)) {
    if (normTitle.includes(key)) {
      return LYRICS_DATABASE[key];
    }
  }

  const { cleanTitle, cleanArtist } = cleanMetadata(title, artist);

  // 2. Try direct LRCLIB get
  try {
    const durationSec = Math.floor(durationMs / 1000);
    const params = new URLSearchParams({
      artist_name: cleanArtist,
      track_name: cleanTitle,
    });
    if (durationSec > 0) {
      params.append("duration", String(durationSec));
    }

    const res = await fetch(`https://lrclib.net/api/get?${params}`);
    if (res.ok) {
      const data = await res.json();
      if (data.syncedLyrics) {
        return parseLrc(data.syncedLyrics);
      } else if (data.plainLyrics) {
        return parsePlainLyrics(data.plainLyrics, durationMs);
      }
    }
  } catch (e) {
    console.warn("LRCLIB direct fetch bypassed, trying search search API", e);
  }

  // 3. Try LRCLIB search fallback
  try {
    const query = `${cleanArtist} ${cleanTitle}`;
    const res = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        // Find the first track with synced or plain lyrics
        const match = data.find((item: any) => item.syncedLyrics || item.plainLyrics);
        if (match) {
          if (match.syncedLyrics) {
            return parseLrc(match.syncedLyrics);
          } else if (match.plainLyrics) {
            return parsePlainLyrics(match.plainLyrics, durationMs);
          }
        }
      }
    }
  } catch (e) {
    console.error("LRCLIB search fallback failed:", e);
  }

  // 4. Default to local fallback generator
  return getLocalFallbackLyrics(title, artist, durationMs);
}
