"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Music2,
  Users,
  ListMusic,
  MessageCircle,
  Heart,
  Sparkles,
  ChevronDown,
  Play,
  Wifi,
  Star,
  ArrowRight,
  BookOpen,
  Zap,
} from "lucide-react";

// ─────────────────────────────────────────────
// Waveform animation component
// ─────────────────────────────────────────────
const WAVEFORM_HEIGHTS = [14, 18, 12, 20, 16]; // stable — no Math.random()

function Waveform({ bars = 5, playing = true }: { bars?: number; playing?: boolean }) {
  return (
    <div className="waveform">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className="waveform-bar"
          style={{
            animationPlayState: playing ? "running" : "paused",
            height: `${WAVEFORM_HEIGHTS[i % WAVEFORM_HEIGHTS.length]}px`,
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// Floating vinyl record
// ─────────────────────────────────────────────
function VinylRecord({ playing = true }: { playing?: boolean }) {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: 200, height: 200 }}
    >
      {/* Glow ring */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: "var(--gradient-brand)",
          opacity: 0.2,
          filter: "blur(30px)",
          animation: "pulse-ring 2s ease-out infinite",
        }}
      />
      {/* Disc */}
      <div
        className="relative rounded-full flex items-center justify-center"
        style={{
          width: 180,
          height: 180,
          background:
            "conic-gradient(from 0deg, #1a1a26, #22223a, #1a1a26, #22223a, #1a1a26)",
          border: "3px solid rgba(139,92,246,0.3)",
          animation: playing ? "spin-slow 12s linear infinite" : "none",
          boxShadow: "0 0 40px rgba(139,92,246,0.3), inset 0 0 20px rgba(0,0,0,0.5)",
        }}
      >
        {/* Label */}
        <div
          className="rounded-full flex items-center justify-center"
          style={{
            width: 60,
            height: 60,
            background: "var(--gradient-brand)",
          }}
        >
          <Music2 size={24} color="#fff" />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Navbar
// ─────────────────────────────────────────────
function Navbar() {
  return (
    <nav
      className="glass"
      style={{
        position: "fixed",
        top: 16,
        left: "50%",
        transform: "translateX(-50%)",
        width: "calc(100% - 48px)",
        maxWidth: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 24px",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "var(--gradient-brand)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Music2 size={16} color="#fff" />
        </div>
        <span
          style={{
            fontFamily: "Outfit, sans-serif",
            fontWeight: 700,
            fontSize: "1.1rem",
          }}
          className="gradient-text"
        >
          TuneUs
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Link href="/login" className="btn btn-ghost" style={{ padding: "8px 20px" }}>
          Sign In
        </Link>
        <Link href="/login" className="btn btn-primary" style={{ padding: "8px 20px" }}>
          Get Started
        </Link>
      </div>
    </nav>
  );
}

// ─────────────────────────────────────────────
// Hero
// ─────────────────────────────────────────────
function Hero() {
  return (
    <section
      className="glow-bg"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "120px 24px 80px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background orbs */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: "15%",
          width: 400,
          height: 400,
          background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)",
          borderRadius: "50%",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "15%",
          right: "15%",
          width: 350,
          height: 350,
          background: "radial-gradient(circle, rgba(236,72,153,0.1) 0%, transparent 70%)",
          borderRadius: "50%",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          maxWidth: 1100,
          width: "100%",
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 64,
          alignItems: "center",
        }}
      >
        {/* Left: text */}
        <div style={{ animation: "fade-up 0.6s ease forwards" }}>
          <div className="badge badge-violet" style={{ marginBottom: 24 }}>
            <Sparkles size={12} />
            Private Music Spaces
          </div>

          <h1 style={{ marginBottom: 20 }}>
            Listen{" "}
            <span className="gradient-text">Together.</span>
            <br />
            Stay Together.
          </h1>

          <p style={{ fontSize: "1.1rem", maxWidth: 480, marginBottom: 40 }}>
            TuneUs creates a private space where you and the people you care about
            can listen to music in perfect sync — with shared queues, live chat,
            and memories you'll keep forever.
          </p>

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <Link href="/login" className="btn btn-primary" style={{ fontSize: "1rem", padding: "14px 32px" }}>
              <Play size={16} fill="currentColor" />
              Start Listening Free
            </Link>
            <a href="#how-it-works" className="btn btn-ghost" style={{ fontSize: "1rem", padding: "14px 28px" }}>
              How it works
              <ArrowRight size={16} />
            </a>
          </div>

          {/* Social proof */}
          <div
            style={{
              marginTop: 40,
              display: "flex",
              alignItems: "center",
              gap: 12,
              color: "var(--color-text-muted)",
              fontSize: "0.85rem",
            }}
          >
            <div style={{ display: "flex" }}>
              {["🧑", "👩", "🧔", "👧"].map((e, i) => (
                <div
                  key={i}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: "var(--color-surface-3)",
                    border: "2px solid var(--color-bg)",
                    marginLeft: i > 0 ? -8 : 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.7rem",
                  }}
                >
                  {e}
                </div>
              ))}
            </div>
            <span>Loved by couples & best friends</span>
            <div style={{ display: "flex", gap: 2 }}>
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={12} fill="#fbbf24" color="#fbbf24" />
              ))}
            </div>
          </div>
        </div>

        {/* Right: vinyl + now playing card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 32,
            animation: "fade-up 0.6s 0.2s ease both",
          }}
        >
          <div className="animate-float">
            <VinylRecord playing />
          </div>

          {/* Fake now-playing card */}
          <div
            className="glass"
            style={{
              padding: "16px 20px",
              width: "100%",
              maxWidth: 320,
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <img
              src="https://i.ytimg.com/vi/h-kSixiaR7w/mqdefault.jpg"
              alt="Golden Hour"
              className="song-thumbnail"
              style={{ width: 48, height: 48, borderRadius: 8, flexShrink: 0 }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: "0.9rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                Golden Hour
              </div>
              <div style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>JVKE</div>
            </div>
            <Waveform bars={5} playing />
          </div>

          {/* Fake presence */}
          <div
            className="glass"
            style={{
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: "0.82rem",
              color: "var(--color-text-secondary)",
            }}
          >
            <div className="presence-dot presence-listening" />
            <span>Arun is listening with you</span>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// Features
// ─────────────────────────────────────────────
const features = [
  {
    icon: Wifi,
    title: "Synchronized Playback",
    desc: "Every play, pause, skip, and seek is instantly synced for everyone in the room — within milliseconds.",
    color: "#8b5cf6",
  },
  {
    icon: ListMusic,
    title: "Shared Queue",
    desc: "Anyone in the room can add songs, upvote favorites, and shape what plays next.",
    color: "#ec4899",
  },
  {
    icon: MessageCircle,
    title: "Live Chat",
    desc: "Talk about the music as it plays. React with emojis, reply to messages, and share the moment.",
    color: "#06b6d4",
  },
  {
    icon: Users,
    title: "Presence & Status",
    desc: "See who's listening, who's away, and who's typing — feel connected even at a distance.",
    color: "#10b981",
  },
  {
    icon: Heart,
    title: "Music Memories",
    desc: "Save special moments to a shared timeline. Every song tells a story — keep yours forever.",
    color: "#f43f5e",
  },
  {
    icon: Sparkles,
    title: "Compatibility Engine",
    desc: "Discover your music compatibility score based on shared genres, artists, and listening time.",
    color: "#f59e0b",
  },
];

function Features() {
  return (
    <section
      id="features"
      style={{
        padding: "100px 24px",
        maxWidth: 1100,
        margin: "0 auto",
      }}
    >
      <div style={{ textAlign: "center", marginBottom: 64 }}>
        <div className="badge badge-pink" style={{ marginBottom: 16 }}>
          <Zap size={12} />
          Features
        </div>
        <h2>
          Everything you need to
          <br />
          <span className="gradient-text">listen together</span>
        </h2>
        <p style={{ marginTop: 16, maxWidth: 500, margin: "16px auto 0" }}>
          TuneUs isn't just a music player. It's a shared space built for relationships.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 20,
        }}
      >
        {features.map((f) => (
          <div key={f.title} className="card glass-hover">
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: `${f.color}20`,
                border: `1px solid ${f.color}40`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <f.icon size={20} color={f.color} />
            </div>
            <h3 style={{ fontSize: "1rem", marginBottom: 8 }}>{f.title}</h3>
            <p style={{ fontSize: "0.875rem", lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// How It Works
// ─────────────────────────────────────────────
const steps = [
  {
    num: "01",
    title: "Create a Room",
    desc: "Give your space a name and invite your partner or friends with a private link or 6-digit code.",
    icon: "🎵",
  },
  {
    num: "02",
    title: "Add Songs",
    desc: "Search YouTube for any song and add it to the shared queue. Everyone in the room controls what plays.",
    icon: "🔍",
  },
  {
    num: "03",
    title: "Listen & Connect",
    desc: "Music plays in perfect sync. Chat, react, and save your favorite moments as memories.",
    icon: "💜",
  },
];

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      style={{
        padding: "100px 24px",
        background: "var(--color-surface)",
        borderTop: "1px solid var(--color-border)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <div className="badge badge-violet" style={{ marginBottom: 16 }}>
            <BookOpen size={12} />
            How It Works
          </div>
          <h2>
            Up and running in{" "}
            <span className="gradient-text">60 seconds</span>
          </h2>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 32,
            position: "relative",
          }}
        >
          {steps.map((step, i) => (
            <div key={step.num} style={{ textAlign: "center" }}>
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  background: "var(--color-surface-2)",
                  border: "2px solid var(--color-border-bright)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "2rem",
                  margin: "0 auto 20px",
                  position: "relative",
                }}
              >
                {step.icon}
                <div
                  className="badge badge-violet"
                  style={{
                    position: "absolute",
                    top: -8,
                    right: -8,
                    padding: "2px 8px",
                    fontSize: "0.65rem",
                  }}
                >
                  {step.num}
                </div>
              </div>
              <h3 style={{ marginBottom: 12, fontSize: "1.1rem" }}>{step.title}</h3>
              <p style={{ fontSize: "0.875rem" }}>{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// Testimonials
// ─────────────────────────────────────────────
const testimonials = [
  {
    quote: "We're in a long-distance relationship and TuneUs has completely changed how we spend evenings together. It feels like we're in the same room.",
    name: "Priya & Arjun",
    role: "Long-distance couple",
    emoji: "💑",
  },
  {
    quote: "Our friend group has a TuneUs room for study sessions. The shared queue is a game changer — no more fighting over AUX.",
    name: "Marcus",
    role: "College student",
    emoji: "🎧",
  },
  {
    quote: "The memories feature made me cry. We have 3 years of songs and moments saved. It's like a musical diary of our friendship.",
    name: "Sophie & Chloe",
    role: "Best friends",
    emoji: "🫶",
  },
];

function Testimonials() {
  return (
    <section
      style={{
        padding: "100px 24px",
        maxWidth: 1100,
        margin: "0 auto",
      }}
    >
      <div style={{ textAlign: "center", marginBottom: 64 }}>
        <h2>
          Real stories from
          <br />
          <span className="gradient-text">real listeners</span>
        </h2>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 20,
        }}
      >
        {testimonials.map((t) => (
          <div key={t.name} className="card glass-hover" style={{ position: "relative" }}>
            <div style={{ fontSize: "2rem", marginBottom: 16 }}>{t.emoji}</div>
            <div style={{ display: "flex", gap: 2, marginBottom: 16 }}>
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={14} fill="#fbbf24" color="#fbbf24" />
              ))}
            </div>
            <p style={{ fontSize: "0.9rem", marginBottom: 20, fontStyle: "italic" }}>
              "{t.quote}"
            </p>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{t.name}</div>
              <div style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>{t.role}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────
const faqs = [
  {
    q: "Is TuneUs free?",
    a: "Yes! The core features — 2-person rooms, shared queues, chat, and basic memories — are completely free. Premium plans with unlimited rooms, AI playlists, and advanced compatibility are coming soon.",
  },
  {
    q: "What music can I play?",
    a: "TuneUs uses YouTube as its music source, giving you access to hundreds of millions of tracks. Simply search by song name, artist, or album.",
  },
  {
    q: "How accurate is the sync?",
    a: "Very accurate. When anyone presses play or seeks, all clients update within ~300–500ms using Supabase Realtime WebSockets. Network latency is automatically compensated.",
  },
  {
    q: "How many people can be in a room?",
    a: "Currently, rooms support up to 2 people in the free tier (perfect for couples and best friend duos). Larger group rooms are a planned premium feature.",
  },
  {
    q: "Are my rooms private?",
    a: "Yes. Every room requires either an invite link or a 6-digit code to join. No one can discover your room without your explicit invitation.",
  },
];

function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section
      id="faq"
      style={{
        padding: "100px 24px",
        background: "var(--color-surface)",
        borderTop: "1px solid var(--color-border)",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <h2>
            Frequently asked <span className="gradient-text">questions</span>
          </h2>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="glass"
              style={{ overflow: "hidden", cursor: "pointer" }}
              onClick={() => setOpen(open === i ? null : i)}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "18px 20px",
                  gap: 16,
                }}
              >
                <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>{faq.q}</span>
                <ChevronDown
                  size={18}
                  style={{
                    color: "var(--color-violet-400)",
                    flexShrink: 0,
                    transform: open === i ? "rotate(180deg)" : "none",
                    transition: "transform 0.2s ease",
                  }}
                />
              </div>
              {open === i && (
                <div
                  style={{
                    padding: "0 20px 18px",
                    color: "var(--color-text-secondary)",
                    fontSize: "0.875rem",
                    lineHeight: 1.7,
                  }}
                >
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// CTA
// ─────────────────────────────────────────────
function CTA() {
  return (
    <section style={{ padding: "100px 24px" }}>
      <div
        style={{
          maxWidth: 800,
          margin: "0 auto",
          textAlign: "center",
          padding: "64px 48px",
          borderRadius: 32,
          background: "linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(236,72,153,0.1) 100%)",
          border: "1px solid var(--color-border-bright)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -60,
            right: -60,
            width: 200,
            height: 200,
            background: "radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)",
            borderRadius: "50%",
          }}
        />
        <div className="badge badge-violet" style={{ marginBottom: 20 }}>
          <Heart size={12} />
          Start Today
        </div>
        <h2 style={{ marginBottom: 16 }}>
          Your music.
          <br />
          <span className="gradient-text">Your people.</span>
        </h2>
        <p style={{ fontSize: "1rem", maxWidth: 460, margin: "0 auto 36px" }}>
          Create your first room in seconds. Invite someone special and start a listening session that'll become a memory.
        </p>
        <Link
          href="/login"
          className="btn btn-primary"
          style={{ fontSize: "1rem", padding: "16px 40px" }}
        >
          <Music2 size={18} />
          Create Your First Room
          <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// Footer
// ─────────────────────────────────────────────
function Footer() {
  return (
    <footer
      style={{
        borderTop: "1px solid var(--color-border)",
        padding: "32px 24px",
        textAlign: "center",
        color: "var(--color-text-muted)",
        fontSize: "0.85rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 8 }}>
        <Music2 size={14} color="var(--color-violet-500)" />
        <span className="gradient-text" style={{ fontWeight: 700, fontFamily: "Outfit, sans-serif" }}>TuneUs</span>
      </div>
      <p>© {new Date().getFullYear()} TuneUs. Listen Together. Stay Together.</p>
    </footer>
  );
}

// ─────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────
export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Testimonials />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
