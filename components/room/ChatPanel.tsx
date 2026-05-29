"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { Room, Profile, Message } from "@/types";
import { Send, Reply, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const EMOJI_REACTIONS = ["❤️", "🔥", "🎧", "🥺", "😭", "😂"];

function MessageBubble({
  msg,
  onReply,
}: {
  msg: Message & { profile?: Profile };
  onReply: (m: Message & { profile?: Profile }) => void;
}) {
  const [showActions, setShowActions] = useState(false);
  const [reactions, setReactions] = useState<{ emoji: string; count: number; users: string[] }[]>([]);

  const handleReact = (emoji: string) => {
    setReactions((prev) => {
      const existing = prev.find((r) => r.emoji === emoji);
      if (existing) {
        if (existing.users.includes("You")) {
          const nextUsers = existing.users.filter((u) => u !== "You");
          if (nextUsers.length === 0) {
            return prev.filter((r) => r.emoji !== emoji);
          }
          return prev.map((r) => (r.emoji === emoji ? { ...r, count: r.count - 1, users: nextUsers } : r));
        } else {
          return prev.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1, users: [...r.users, "You"] } : r));
        }
      } else {
        return [...prev, { emoji, count: 1, users: ["You"] }];
      }
    });
  };

  const [formattedTime, setFormattedTime] = useState<string>("");

  useEffect(() => {
    setFormattedTime(new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }, [msg.created_at]);

  return (
    <div
      style={{
        display: "flex",
        gap: 12,
        marginBottom: 16,
        alignItems: "flex-start",
        position: "relative",
      }}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Avatar */}
      {msg.profile?.avatar_url ? (
        <img src={msg.profile.avatar_url} alt={msg.profile.username} className="avatar avatar-sm" style={{ width: 34, height: 34 }} />
      ) : (
        <div className="avatar avatar-sm" style={{ width: 34, height: 34, background: "var(--gradient-brand)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", color: "#fff", fontWeight: 600 }}>
          {msg.profile?.username?.[0]?.toUpperCase() ?? "?"}
        </div>
      )}

      {/* Message Info Column */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 2 }}>
          <span style={{ fontWeight: 600, fontSize: "0.82rem", color: "#fff" }}>
            {msg.profile?.username ?? "Someone"}
          </span>
          <span style={{ fontSize: "0.68rem", color: "var(--color-text-muted)" }}>
            {formattedTime}
          </span>
        </div>

        {/* Reply Context */}
        {msg.reply_to && (
          <div
            style={{
              padding: "2px 6px",
              background: "rgba(255,255,255,0.03)",
              borderRadius: "4px",
              borderLeft: "2px solid var(--color-pink-500)",
              fontSize: "0.7rem",
              color: "var(--color-text-secondary)",
              marginBottom: 4,
              display: "inline-block",
            }}
          >
            Replying to another message
          </div>
        )}

        {/* Message Content */}
        <div
          style={{
            fontSize: "0.85rem",
            lineHeight: 1.4,
            color: "var(--color-text-primary)",
            wordBreak: "break-word",
          }}
        >
          {msg.content}
        </div>

        {/* Reaction badges */}
        {reactions.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
            {reactions.map((r) => (
              <button
                key={r.emoji}
                onClick={() => handleReact(r.emoji)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "2px 6px",
                  background: r.users.includes("You") ? "rgba(236, 72, 153, 0.15)" : "rgba(255,255,255,0.03)",
                  border: r.users.includes("You") ? "1px solid rgba(236, 72, 153, 0.3)" : "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "6px",
                  fontSize: "0.72rem",
                  color: r.users.includes("You") ? "var(--color-pink-400)" : "var(--color-text-secondary)",
                  cursor: "pointer",
                  fontWeight: 600,
                  transition: "all 0.15s ease",
                }}
              >
                <span>{r.emoji}</span>
                <span>{r.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Floating Hover Action Menu */}
      {showActions && (
        <div
          style={{
            position: "absolute",
            top: -12,
            right: 8,
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "2px 6px",
            background: "rgba(17, 17, 24, 0.9)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-sm)",
            fontSize: "0.8rem",
            zIndex: 10,
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
        >
          <button
            style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "var(--color-text-secondary)", display: "flex", alignItems: "center" }}
            onClick={() => onReply(msg)}
            title="Reply"
          >
            <Reply size={12} />
          </button>
          {EMOJI_REACTIONS.map((e) => (
            <button
              key={e}
              onClick={() => handleReact(e)}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 2, fontSize: "0.82rem", lineHeight: 1 }}
            >
              {e}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ChatPanel({
  room,
  currentUser,
  initialMessages,
}: {
  room: Room;
  currentUser: Profile;
  initialMessages: (Message & { profile: Profile })[];
}) {
  const supabase = createClient();
  const { presence } = usePlayerStore();
  const [messages, setMessages] = useState<(Message & { profile?: Profile })[]>(initialMessages);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<(Message & { profile?: Profile }) | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<any>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Subscribe to new messages
  useEffect(() => {
    const channel = supabase
      .channel(`room:${room.id}:chat`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        async (payload) => {
          if ((payload.new as any).room_id !== room.id) return;
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", (payload.new as any).user_id)
            .single();
          
          setMessages((prev) => {
            if (prev.some((m) => m.id === (payload.new as any).id)) return prev;
            return [...prev, { ...payload.new, profile } as any];
          });
        }
      )
      .subscribe();
    return () => { channel.unsubscribe(); };
  }, [room.id]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const content = text.trim();
    setText("");
    setReplyTo(null);

    await supabase.from("messages").insert({
      room_id: room.id,
      user_id: currentUser.id,
      content,
      reply_to: replyTo?.id ?? null,
    });
  }

  const typingUsers = presence.filter(
    (p) => p.status === "typing" && p.user_id !== currentUser.id
  );

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Typing Indicator */}
      {typingUsers.length > 0 && (
        <div style={{ padding: "4px 16px", background: "rgba(0,0,0,0.15)", flexShrink: 0 }}>
          <span style={{ fontSize: "0.72rem", color: "var(--color-violet-400)" }}>
            {typingUsers.map((u) => u.username).join(", ")} typing…
          </span>
        </div>
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 4px" }} className="custom-scrollbar">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            msg={msg}
            onReply={setReplyTo}
          />
        ))}
        <div ref={endRef} />
      </div>

      {/* Reply indicator */}
      {replyTo && (
        <div
          style={{
            padding: "6px 12px",
            background: "var(--color-surface-2)",
            borderTop: "1px solid var(--color-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "0.78rem",
            color: "var(--color-text-muted)",
          }}
        >
          <span>↩ Replying to <strong>{replyTo.profile?.username ?? "someone"}</strong>: {replyTo.content.slice(0, 40)}</span>
          <button
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-muted)" }}
            onClick={() => setReplyTo(null)}
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={sendMessage}
        style={{
          padding: "12px 16px",
          borderTop: "1px solid var(--color-border)",
          display: "flex",
          gap: 10,
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <input
          id="chat-input"
          className="input"
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ flex: 1, height: 38, borderRadius: "20px" }}
        />
        <button
          id="chat-send"
          type="submit"
          style={{
            width: 38,
            height: 38,
            borderRadius: "50%",
            background: "var(--color-pink-500)",
            border: "none",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
            boxShadow: "0 2px 8px rgba(236, 72, 153, 0.3)",
            transition: "all 0.2s ease",
          }}
          disabled={!text.trim()}
        >
          <Send size={14} style={{ marginLeft: 2 }} />
        </button>
      </form>
    </div>
  );
}
