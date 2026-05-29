import { YouTubeSearchResult } from "@/types";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const API_KEY = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY!;

function decodeHtmlEntities(str: string): string {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x2F;/g, "/");
}

/**
 * Search YouTube for music videos.
 */
export async function searchYouTube(
  query: string,
  maxResults = 10
): Promise<YouTubeSearchResult[]> {
  const params = new URLSearchParams({
    part: "snippet",
    q: query,
    type: "video",
    videoCategoryId: "10", // Music category
    videoEmbeddable: "true", // Filter out non-embeddable videos
    maxResults: String(maxResults),
    key: API_KEY,
  });

  const res = await fetch(`${YOUTUBE_API_BASE}/search?${params}`);
  if (!res.ok) throw new Error(`YouTube search failed: ${res.status}`);

  const data = await res.json();

  return (data.items ?? []).map((item: any) => ({
    videoId: item.id.videoId,
    title: decodeHtmlEntities(item.snippet.title),
    channelTitle: decodeHtmlEntities(item.snippet.channelTitle),
    thumbnail:
      item.snippet.thumbnails?.medium?.url ??
      item.snippet.thumbnails?.default?.url,
  }));
}

/**
 * Get video duration for a list of video IDs.
 */
export async function getVideoDurations(
  videoIds: string[]
): Promise<Record<string, number>> {
  const params = new URLSearchParams({
    part: "contentDetails",
    id: videoIds.join(","),
    key: API_KEY,
  });

  const res = await fetch(`${YOUTUBE_API_BASE}/videos?${params}`);
  if (!res.ok) return {};

  const data = await res.json();
  const result: Record<string, number> = {};

  for (const item of data.items ?? []) {
    result[item.id] = parseDuration(item.contentDetails.duration);
  }
  return result;
}

/**
 * Convert ISO 8601 duration (PT4M32S) to milliseconds.
 */
function parseDuration(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] ?? "0");
  const minutes = parseInt(match[2] ?? "0");
  const seconds = parseInt(match[3] ?? "0");
  return (hours * 3600 + minutes * 60 + seconds) * 1000;
}

/**
 * Get details for a single YouTube video.
 */
export async function getVideoDetails(
  videoId: string
): Promise<{ title: string; channelTitle: string; thumbnail: string } | null> {
  const params = new URLSearchParams({
    part: "snippet",
    id: videoId,
    key: API_KEY,
  });

  const res = await fetch(`${YOUTUBE_API_BASE}/videos?${params}`);
  if (!res.ok) return null;

  const data = await res.json();
  const item = data.items?.[0];
  if (!item) return null;

  return {
    title: decodeHtmlEntities(item.snippet.title),
    channelTitle: decodeHtmlEntities(item.snippet.channelTitle),
    thumbnail:
      item.snippet.thumbnails?.medium?.url ??
      item.snippet.thumbnails?.default?.url,
  };
}

/**
 * Build a Song object from a YouTube search result + duration.
 */
export function buildSong(
  result: YouTubeSearchResult,
  durationMs = 0
) {
  return {
    id: result.videoId,
    title: result.title,
    artist: result.channelTitle,
    thumbnail: result.thumbnail,
    duration_ms: durationMs,
    source_url: `https://www.youtube.com/watch?v=${result.videoId}`,
  };
}

/**
 * Helper to extract YouTube video ID from a URL.
 */
export function extractYouTubeId(url: string): string | null {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

