"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Music2, Lock, Mail, GitBranch, Globe, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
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

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setLoading("email");

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      setLoading(null);
      if (error) {
        toast.error(error.message);
      } else {
        if (data?.session) {
          toast.success("Signed up successfully!");
          window.location.href = "/dashboard";
        } else {
          toast.success("Account created! You can now log in (or verify email if confirmation is enabled).");
          setIsSignUp(false);
        }
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      setLoading(null);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Signed in successfully!");
        window.location.href = "/dashboard";
      }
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
            {isSignUp ? "Create an Account" : "Welcome to TuneUs"}
          </h2>
          <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            {isSignUp ? "Sign up to start sharing music" : "Sign in to start listening together"}
          </p>
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleEmailAuth} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>Email Address</label>
            <div style={{ position: "relative" }}>
              <Mail size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-muted)" }} />
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={!!loading}
                style={{ paddingLeft: 38 }}
              />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>Password</label>
            <div style={{ position: "relative" }}>
              <Lock size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-muted)" }} />
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={!!loading}
                style={{ paddingLeft: 38 }}
                minLength={6}
              />
            </div>
          </div>

          <button
            id="login-submit"
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: 8 }}
            disabled={!!loading || !email.trim() || !password.trim()}
          >
            {loading === "email" ? (
              <Loader2 size={16} style={{ animation: "spin-slow 1s linear infinite" }} />
            ) : isSignUp ? (
              "Sign Up"
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* Toggle between Sign In and Sign Up */}
        <div style={{ textAlign: "center", marginTop: 16, fontSize: "0.82rem" }}>
          <span style={{ color: "var(--color-text-muted)" }}>
            {isSignUp ? "Already have an account? " : "Don't have an account? "}
          </span>
          <button
            type="button"
            style={{
              background: "none",
              border: "none",
              color: "var(--color-violet-400)",
              cursor: "pointer",
              fontWeight: 500,
              padding: 0,
            }}
            onClick={() => setIsSignUp(!isSignUp)}
          >
            {isSignUp ? "Sign In" : "Sign Up"}
          </button>
        </div>

        {/* Divider */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            margin: "24px 0",
            color: "var(--color-text-muted)",
            fontSize: "0.8rem",
          }}
        >
          <div className="divider" style={{ flex: 1 }} />
          <span>or continue with</span>
          <div className="divider" style={{ flex: 1 }} />
        </div>

        {/* OAuth buttons */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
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
