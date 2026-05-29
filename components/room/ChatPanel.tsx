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
  isOwn,
  onReply,
}: {
  msg: Message & { profile?: Profile };
  isOwn: boolean;
  onReply: (m: Message & { profile?: Profile }) => void;
}) {
  const [showEmoji, setShowEmoji] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: isOwn ? "row-reverse" : "row",
        gap: 8,
        marginBottom: 12,
        alignItems: "flex-end",
      }}
      onMouseEnter={() => setShowEmoji(true)}
      onMouseLeave={() => setShowEmoji(false)}
    >
      {/* Avatar */}
      {msg.profile?.avatar_url ? (
        <img src={msg.profile.avatar_url} alt={msg.profile.username} className="avatar avatar-sm" style={{ flexShrink: 0 }} />
      ) : (
        <div className="avatar avatar-sm" style={{ background: "var(--gradient-brand)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.6rem", color: "#fff", flexShrink: 0 }}>
          {msg.profile?.username?.[0]?.toUpperCase() ?? "?"}
        </div>
      )}

      <div style={{ maxWidth: "70%", minWidth: 0 }}>
        {!isOwn && (
          <div style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", marginBottom: 3, paddingLeft: 4 }}>
            {msg.profile?.username ?? "Someone"}
          </div>
        )}

        {/* Reply context */}
        {msg.reply_to && (
          <div
            style={{
              padding: "4px 8px",
              background: "var(--color-surface-3)",
              borderRadius: "6px 6px 0 0",
              borderLeft: "2px solid var(--color-violet-500)",
              fontSize: "0.72rem",
              color: "var(--color-text-muted)",
              marginBottom: 2,
            }}
          >
            Replying…
          </div>
        )}

        <div
          style={{
            padding: "8px 12px",
            borderRadius: isOwn ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
            background: isOwn ? "var(--gradient-brand)" : "var(--color-surface-2)",
            border: isOwn ? "none" : "1px solid var(--color-border)",
            fontSize: "0.875rem",
            lineHeight: 1.5,
            wordBreak: "break-word",
          }}
        >
          {msg.content}
        </div>
        <div style={{ fontSize: "0.68rem", color: "var(--color-text-muted)", marginTop: 3, paddingLeft: isOwn ? 0 : 4, textAlign: isOwn ? "right" : "left" }}>
          {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
        </div>
      </div>

      {/* Quick actions */}
      {showEmoji && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "2px 6px",
            background: "var(--color-surface-2)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-full)",
            fontSize: "0.8rem",
            alignSelf: "center",
          }}
        >
          <button
            style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "var(--color-text-muted)" }}
            onClick={() => onReply(msg)}
            title="Reply"
          >
            <Reply size={12} />
          </button>
          {EMOJI_REACTIONS.map((e) => (
            <button
              key={e}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 1 }}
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
            // Guard against duplicate message keys in state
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
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", borderTop: "1px solid var(--color-border)" }}>
      {/* Header */}
      <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--color-border)", flexShrink: 0, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>Chat</span>
        {typingUsers.length > 0 && (
          <span style={{ fontSize: "0.72rem", color: "var(--color-violet-400)" }}>
            {typingUsers.map((u) => u.username).join(", ")} typing…
          </span>
        )}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 12px 4px" }}>
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            msg={msg}
            isOwn={msg.user_id === currentUser.id}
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
          padding: 12,
          borderTop: "1px solid var(--color-border)",
          display: "flex",
          gap: 8,
          flexShrink: 0,
        }}
      >
        <input
          id="chat-input"
          className="input"
          placeholder="Say something…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ flex: 1 }}
        />
        <button
          id="chat-send"
          type="submit"
          className="btn btn-primary"
          style={{ padding: "0 14px", flexShrink: 0 }}
          disabled={!text.trim()}
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
