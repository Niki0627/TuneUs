"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Music2, Mail, GitBranch, Globe, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);
  const supabase = createClient();

  async function signInWithGoogle() {
    setLoading("google");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) { toast.error(error.message); setLoading(null); }
  }

  async function signInWithGitHub() {
    setLoading("github");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) { toast.error(error.message); setLoading(null); }
  }

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading("magic");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(null);
    if (error) {
      toast.error(error.message);
    } else {
      setMagicSent(true);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background orbs */}
      <div style={{ position: "absolute", top: "10%", left: "10%", width: 500, height: 500, background: "radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 65%)", borderRadius: "50%", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "10%", right: "10%", width: 400, height: 400, background: "radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 65%)", borderRadius: "50%", pointerEvents: "none" }} />

      <div
        className="glass"
        style={{ width: "100%", maxWidth: 440, padding: "48px 40px", animation: "fade-up 0.4s ease forwards" }}
      >
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "var(--gradient-brand)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
              boxShadow: "0 0 30px rgba(139,92,246,0.4)",
            }}
          >
            <Music2 size={26} color="#fff" />
          </div>
          <h2 style={{ fontSize: "1.6rem", marginBottom: 8 }}>
            {magicSent ? "Check your email" : "Welcome to TuneUs"}
          </h2>
          <p style={{ fontSize: "0.875rem" }}>
            {magicSent
              ? `We sent a magic link to ${email}`
              : "Sign in to start listening together"}
          </p>
        </div>

        {magicSent ? (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "3rem", marginBottom: 16 }}>📬</div>
            <p style={{ fontSize: "0.875rem", marginBottom: 24 }}>
              Click the link in your email to sign in. You can close this tab.
            </p>
            <button
              className="btn btn-ghost"
              style={{ width: "100%" }}
              onClick={() => setMagicSent(false)}
            >
              <ArrowLeft size={16} />
              Try again
            </button>
          </div>
        ) : (
          <>
            {/* OAuth buttons */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
              <button
                id="login-google"
                className="btn btn-ghost"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={signInWithGoogle}
                disabled={!!loading}
              >
                {loading === "google" ? (
                  <Loader2 size={16} style={{ animation: "spin-slow 1s linear infinite" }} />
                ) : (
                  <Globe size={16} />
                )}
                Continue with Google
              </button>

              <button
                id="login-github"
                className="btn btn-ghost"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={signInWithGitHub}
                disabled={!!loading}
              >
                {loading === "github" ? (
                  <Loader2 size={16} style={{ animation: "spin-slow 1s linear infinite" }} />
                ) : (
                  <GitBranch size={16} />
                )}
                Continue with GitHub
              </button>
            </div>

            {/* Divider */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 24,
                color: "var(--color-text-muted)",
                fontSize: "0.8rem",
              }}
            >
              <div className="divider" style={{ flex: 1 }} />
              <span>or continue with email</span>
              <div className="divider" style={{ flex: 1 }} />
            </div>

            {/* Magic link */}
            <form onSubmit={sendMagicLink} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={!!loading}
              />
              <button
                id="login-magic"
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%" }}
                disabled={!!loading || !email.trim()}
              >
                {loading === "magic" ? (
                  <Loader2 size={16} style={{ animation: "spin-slow 1s linear infinite" }} />
                ) : (
                  <Mail size={16} />
                )}
                Send Magic Link
              </button>
            </form>

            <p
              style={{
                textAlign: "center",
                marginTop: 24,
                fontSize: "0.8rem",
                color: "var(--color-text-muted)",
              }}
            >
              By signing in you agree to our{" "}
              <a href="#" style={{ color: "var(--color-violet-400)" }}>Terms</a>{" "}
              and{" "}
              <a href="#" style={{ color: "var(--color-violet-400)" }}>Privacy Policy</a>.
            </p>
          </>
        )}

        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            marginTop: 24,
            fontSize: "0.8rem",
            color: "var(--color-text-muted)",
          }}
        >
          <ArrowLeft size={14} />
          Back to home
        </Link>
      </div>
    </div>
  );
}
