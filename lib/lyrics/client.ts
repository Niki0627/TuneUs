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
  ],
  "lover": [
    { time: 0, text: "🎵 (Acoustic Intro) 🎵" },
    { time: 4000, text: "We could leave the Christmas lights up 'til January" },
    { time: 10000, text: "And this is our place, we make the rules" },
    { time: 15000, text: "And there's a dazzling haze, a mysterious way about you dear" },
    { time: 22000, text: "Have I known you 20 seconds or 20 years?" },
    { time: 28000, text: "Can I go where you go?" },
    { time: 33000, text: "Can we always be this close forever and ever?" },
    { time: 40000, text: "And ah, take me out, and take me home" },
    { time: 46000, text: "You're my, my, my, my..." },
    { time: 50000, text: "Lover 💜" },
  ],
  "perfect": [
    { time: 0, text: "🎵 (Intro Guitar) 🎵" },
    { time: 6000, text: "I found a love for me..." },
    { time: 13000, text: "Oh darling, just dive right in and follow my lead" },
    { time: 20000, text: "Well, I found a girl, beautiful and sweet" },
    { time: 27000, text: "Oh, I never knew you were the someone waiting for me" },
    { time: 34000, text: "'Cause we were just kids when we fell in love" },
    { time: 40000, text: "Not knowing what it was" },
    { time: 45000, text: "I will not give you up this time" },
    { time: 51000, text: "But darling, just kiss me slow, your heart is all I own" },
    { time: 59000, text: "And in your eyes, you're holding mine..." },
  ],
  "blinding": [
    { time: 0, text: "🎵 (Synthesizer Intro) 🎵" },
    { time: 7000, text: "I've been on my own for long enough" },
    { time: 12000, text: "Maybe you can show me how to love, maybe" },
    { time: 17000, text: "I'm going through withdrawals" },
    { time: 20000, text: "You don't even have to do too much" },
    { time: 24000, text: "You can turn me on with just a touch, baby" },
    { time: 29000, text: "I look around and Sin City's cold and empty" },
    { time: 35000, text: "No one's around to judge me" },
    { time: 39000, text: "I can't see clearly when you're gone" },
    { time: 44000, text: "I said, ooh, I'm blinded by the lights ✨" },
  ]
};

// Generates a beautiful set of lyrics dynamically based on the song metadata if not in database
export function getLyrics(title: string, artist: string, durationMs: number): LyricLine[] {
  const normTitle = title.toLowerCase();
  
  // 1. Check pre-defined database
  for (const key of Object.keys(LYRICS_DATABASE)) {
    if (normTitle.includes(key)) {
      return LYRICS_DATABASE[key];
    }
  }

  // 2. Fallback: Generate custom timed lyrics based on the song metadata
  const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, "").trim();
  const lyricVerses = [
    `🎵 (Intro Instrumental - ${artist}) 🎵`,
    `Listening together to ${cleanTitle}...`,
    "Lost in the sound of this moment...",
    "Sharing this vibe with you, staying connected...",
    `🎵 (Melody Building) 🎵`,
    "Every beat brings us a little closer...",
    "A song to remember, a moment to save...",
    "There's something magical about this track...",
    "No matter the distance, we are right here...",
    `🎵 (Outro Instrumental) 🎵`
  ];

  const duration = durationMs || 180000; // default 3 min
  const step = Math.floor(duration / lyricVerses.length);

  return lyricVerses.map((text, index) => ({
    time: index * step,
    text
  }));
}
