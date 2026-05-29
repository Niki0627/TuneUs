"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/stores/playerStore";
import { Room, Profile, RoomMember, RoomState, QueueTrack, Message } from "@/types";
import PlayerBar from "./PlayerBar";
import QueuePanel from "./QueuePanel";
import ChatPanel from "./ChatPanel";
import MemberList from "./MemberList";
import RoomHeader from "./RoomHeader";
import TuneNotesPanel from "./TuneNotesPanel";
import NowPlayingCard from "./NowPlayingCard";
import {
  Home, LayoutDashboard, Compass, Music, Heart, ListMusic, BookHeart, HeartHandshake, Plus, LogOut, MessageSquare, PenLine, Sparkles
} from "lucide-react";

interface Props {
  room: Room;
  currentUser: Profile;
  initialMembers: (RoomMember & { profile: Profile })[];
  initialRoomState: RoomState | null;
  initialQueue: (QueueTrack & { profile: Profile })[];
  initialMessages: (Message & { profile: Profile })[];
  userRooms: any[];
}

export default function RoomClient({
  room,
  currentUser,
  initialMembers,
  initialRoomState,
  initialQueue,
  initialMessages,
  userRooms = [],
}: Props) {
  const supabase = createClient();
  const { setRoomState, setQueue, setPresence } = usePlayerStore();
  const channelRef = useRef<any>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [activeTab, setActiveTab] = useState<"queue" | "notes" | "chat">("queue");
  const [rightTab, setRightTab] = useState<"chat" | "notes">("chat");
  const [mounted, setMounted] = useState(false);

  // Initialize store with server data
  useEffect(() => {
    if (initialRoomState) setRoomState(initialRoomState);
    setQueue(initialQueue);
  }, []);

  // Monitor screen size for responsiveness
  useEffect(() => {
    setMounted(true);
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 1024);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Subscribe to Supabase Realtime
  useEffect(() => {
    // Presence channel
    const presenceChannel = supabase.channel(`room:${room.code}:presence`, {
      config: { presence: { key: currentUser.id } },
    });

    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const state = presenceChannel.presenceState();
        const presenceListRaw = Object.values(state).flat() as any[];

        // Deduplicate presence entries by user_id, keeping the most recent one
        const uniqueMap = new Map<string, any>();
        presenceListRaw.forEach((p) => {
          if (!p.user_id) return;
          const existing = uniqueMap.get(p.user_id);
          if (!existing || new Date(p.online_at) > new Date(existing.online_at)) {
            uniqueMap.set(p.user_id, p);
          }
        });

        const presenceList = Array.from(uniqueMap.values()).map((p: any) => ({
          user_id: p.user_id,
          username: p.username,
          avatar_url: p.avatar_url,
          status: p.status,
          online_at: p.online_at,
        }));
        setPresence(presenceList);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({
            user_id: currentUser.id,
            username: currentUser.username,
            avatar_url: currentUser.avatar_url,
            status: "listening",
            online_at: new Date().toISOString(),
          });
        }
      });

    // Room state changes
    const stateChannel = supabase
      .channel(`room:${room.id}:state`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "room_state" },
        (payload) => {
          if ((payload.new as any).room_id !== room.id) return;
          if ((payload.new as any).updated_by !== currentUser.id) {
            setRoomState(payload.new as RoomState);
          }
        }
      )
      .subscribe();

    // Queue changes
    const queueChannel = supabase
      .channel(`room:${room.id}:queue`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queue_tracks" },
        async (payload) => {
          const targetRoomId = (payload.new as any)?.room_id || (payload.old as any)?.room_id;
          if (targetRoomId !== room.id) return;

          // Refetch full queue
          const { data } = await supabase
            .from("queue_tracks")
            .select("*, profile:profiles(*)")
            .eq("room_id", room.id)
            .order("position", { ascending: true });
          setQueue(data ?? []);
        }
      )
      .subscribe();

    channelRef.current = { presenceChannel, stateChannel, queueChannel };

    return () => {
      presenceChannel.unsubscribe();
      stateChannel.unsubscribe();
      queueChannel.unsubscribe();
    };
  }, [room.id]);

  // Sidebar navigation component matching the image layout
  const Sidebar = () => (
    <div
      style={{
        width: 240,
        background: "#08080c",
        borderRight: "1px solid var(--color-border)",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        flexShrink: 0,
      }}
    >
      {/* Brand logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "24px 24px 20px" }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            background: "var(--gradient-brand)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Music size={14} color="#fff" />
        </div>
        <span style={{ fontFamily: "Outfit, sans-serif", fontWeight: 900, fontSize: "1.1rem", color: "#fff", letterSpacing: "-0.01em" }}>
          TuneUs
        </span>
      </div>

      {/* Nav Menu */}
      <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: "0 12px", marginBottom: 20 }}>
        {[
          { icon: Home, label: "Home", href: "/dashboard", active: false },
          { icon: LayoutDashboard, label: "Rooms", href: "/dashboard", active: true },
          { icon: Compass, label: "Explore", href: "/dashboard", active: false },
          { icon: Music, label: "Library", href: "/dashboard", active: false },
          { icon: Heart, label: "Liked Songs", href: "/dashboard", active: false },
          { icon: ListMusic, label: "Playlists", href: "/dashboard", active: false },
          { icon: BookHeart, label: "Memories", href: "/memories", active: false },
          { icon: HeartHandshake, label: "Compatibility", href: "/dashboard", active: false },
        ].map((item, idx) => (
          <a
            key={idx}
            href={item.href}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "8px 16px",
              borderRadius: "var(--radius-md)",
              fontSize: "0.85rem",
              fontWeight: 500,
              color: item.active ? "var(--color-pink-400)" : "var(--color-text-secondary)",
              background: item.active ? "rgba(236,72,153,0.06)" : "transparent",
              transition: "all 0.15s ease",
            }}
            className="hover:bg-[rgba(255,255,255,0.02)]"
          >
            <item.icon size={16} />
            <span>{item.label}</span>
          </a>
        ))}
      </div>

      {/* Your Rooms Section */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 12px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 12px",
            fontSize: "0.72rem",
            color: "var(--color-text-muted)",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          <span>Your Rooms</span>
          <a href="/dashboard" style={{ color: "var(--color-text-muted)" }}>
            <Plus size={14} />
          </a>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 4 }}>
          {userRooms.map((ur) => {
            const isActiveRoom = ur.id === room.id;
            return (
              <a
                key={ur.id}
                href={`/room/${ur.code}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  borderRadius: "var(--radius-md)",
                  background: isActiveRoom ? "rgba(255,255,255,0.04)" : "transparent",
                  border: "1px solid transparent",
                  transition: "all 0.15s ease",
                }}
                className="hover:bg-[rgba(255,255,255,0.02)]"
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "6px",
                      background: isActiveRoom ? "var(--gradient-brand)" : "rgba(255,255,255,0.03)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.75rem",
                      color: "#fff",
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {ur.name[0].toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: "0.82rem", fontWeight: 600, color: isActiveRoom ? "var(--color-pink-400)" : "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {ur.name}
                    </div>
                    <div style={{ fontSize: "0.68rem", color: "var(--color-text-muted)", marginTop: 2 }}>
                      {ur.member_count} members
                    </div>
                  </div>
                </div>
                {isActiveRoom && (
                  <div className="waveform" style={{ height: 10, gap: 2, flexShrink: 0 }}>
                    <div className="waveform-bar" style={{ width: 1.5, height: 10, background: "var(--color-pink-500)" }} />
                    <div className="waveform-bar" style={{ width: 1.5, height: 10, background: "var(--color-pink-500)" }} />
                    <div className="waveform-bar" style={{ width: 1.5, height: 10, background: "var(--color-pink-500)" }} />
                  </div>
                )}
              </a>
            );
          })}
        </div>
      </div>

      {/* User profile card */}
      <div
        style={{
          padding: "16px 20px",
          borderTop: "1px solid var(--color-border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "rgba(0,0,0,0.15)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          {currentUser.avatar_url ? (
            <img src={currentUser.avatar_url} alt={currentUser.username} className="avatar avatar-sm" style={{ width: 32, height: 32 }} />
          ) : (
            <div className="avatar avatar-sm" style={{ width: 32, height: 32, background: "var(--gradient-brand)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", color: "#fff", fontWeight: 600 }}>
              {currentUser.username?.[0]?.toUpperCase()}
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {currentUser.username}
            </div>
            <div style={{ fontSize: "0.68rem", color: "var(--color-text-secondary)", marginTop: 1 }}>
              View profile
            </div>
          </div>
        </div>
        
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = "/";
          }}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--color-text-secondary)",
            padding: 4,
            display: "flex",
            alignItems: "center",
          }}
          title="Sign out"
        >
          <LogOut size={14} />
        </button>
      </div>
    </div>
  );

  // Desktop view layout
  const renderDesktopLayout = () => (
    <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
      {/* Left Sidebar */}
      <Sidebar />

      {/* Center Layout: Header + Now Playing Card + Queue Panel */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          overflow: "hidden",
          background: "#060609",
        }}
      >
        <RoomHeader room={room} />
        <div
          className="custom-scrollbar"
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px 28px 120px", // space for bottom player bar
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          <NowPlayingCard currentUser={currentUser} initialMembers={initialMembers} />
          <QueuePanel room={room} currentUser={currentUser} />
        </div>
      </div>

      {/* Right Sidebar: Members + Chat/Notes tabs */}
      <div
        style={{
          width: 340,
          background: "#08080c",
          borderLeft: "1px solid var(--color-border)",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          flexShrink: 0,
        }}
      >
        {/* Members list (Top half) */}
        <div style={{ height: "40%", borderBottom: "1px solid var(--color-border)", overflow: "hidden" }}>
          <MemberList />
        </div>

        {/* Chat / Notes tabs (Bottom half) */}
        <div style={{ height: "60%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Tab selectors */}
          <div
            style={{
              display: "flex",
              borderBottom: "1px solid var(--color-border)",
              background: "rgba(10,10,15,0.2)",
              flexShrink: 0,
            }}
          >
            <button
              onClick={() => setRightTab("chat")}
              style={{
                flex: 1,
                padding: "12px 0",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: rightTab === "chat" ? "#fff" : "var(--color-text-secondary)",
                borderBottom: rightTab === "chat" ? "2px solid var(--color-pink-500)" : "2px solid transparent",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MessageSquare size={13} />
                Chat
              </span>
            </button>
            <button
              onClick={() => setRightTab("notes")}
              style={{
                flex: 1,
                padding: "12px 0",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: rightTab === "notes" ? "#fff" : "var(--color-text-secondary)",
                borderBottom: rightTab === "notes" ? "2px solid var(--color-pink-500)" : "2px solid transparent",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <PenLine size={13} />
                Tune Notes
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: "50%",
                    background: "var(--color-pink-500)",
                    display: "inline-block",
                  }}
                />
              </span>
            </button>
          </div>

          {/* Tab Panel contents */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", paddingBottom: 80 }}>
            {rightTab === "chat" ? (
              <ChatPanel
                room={room}
                currentUser={currentUser}
                initialMessages={initialMessages}
              />
            ) : (
              <TuneNotesPanel room={room} currentUser={currentUser} />
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // Mobile stacked layout
  const renderMobileLayout = () => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden", background: "#060609", paddingBottom: 80 }}>
      {/* Mobile Header */}
      <RoomHeader room={room} />

      {/* Tab Navigation */}
      <div
        style={{
          display: "flex",
          background: "var(--color-surface)",
          borderBottom: "1px solid var(--color-border)",
          flexShrink: 0,
        }}
      >
        <button
          onClick={() => setActiveTab("queue")}
          style={{
            flex: 1,
            padding: "14px 0",
            fontSize: "0.85rem",
            fontWeight: 600,
            color: activeTab === "queue" ? "#ffffff" : "var(--color-text-secondary)",
            borderBottom: activeTab === "queue" ? "2px solid var(--color-pink-500)" : "2px solid transparent",
            background: "transparent",
            border: "none",
            cursor: "pointer",
          }}
        >
          Queue
        </button>
        <button
          onClick={() => setActiveTab("notes")}
          style={{
            flex: 1,
            padding: "14px 0",
            fontSize: "0.85rem",
            fontWeight: 600,
            color: activeTab === "notes" ? "#ffffff" : "var(--color-text-secondary)",
            borderBottom: activeTab === "notes" ? "2px solid var(--color-pink-500)" : "2px solid transparent",
            background: "transparent",
            border: "none",
            cursor: "pointer",
          }}
        >
          Tune Notes
        </button>
        <button
          onClick={() => setActiveTab("chat")}
          style={{
            flex: 1,
            padding: "14px 0",
            fontSize: "0.85rem",
            fontWeight: 600,
            color: activeTab === "chat" ? "#ffffff" : "var(--color-text-secondary)",
            borderBottom: activeTab === "chat" ? "2px solid var(--color-pink-500)" : "2px solid transparent",
            background: "transparent",
            border: "none",
            cursor: "pointer",
          }}
        >
          Chat
        </button>
      </div>

      {/* Tab Panels */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", position: "relative" }}>
        {activeTab === "queue" && (
          <div style={{ display: "flex", flex: 1, flexDirection: "column", height: "100%", padding: 12 }}>
            <NowPlayingCard currentUser={currentUser} initialMembers={initialMembers} />
            <div style={{ height: 16 }} />
            <QueuePanel room={room} currentUser={currentUser} />
          </div>
        )}
        {activeTab === "notes" && (
          <div style={{ display: "flex", flex: 1, flexDirection: "column", height: "100%" }}>
            <TuneNotesPanel room={room} currentUser={currentUser} />
          </div>
        )}
        {activeTab === "chat" && (
          <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", overflow: "hidden" }}>
            <div style={{ maxHeight: 110, overflowY: "auto", borderBottom: "1px solid var(--color-border)", background: "rgba(0,0,0,0.15)" }}>
              <MemberList />
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <ChatPanel
                room={room}
                currentUser={currentUser}
                initialMessages={initialMessages}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Main View Area */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {!mounted || !isMobile ? renderDesktopLayout() : renderMobileLayout()}
      </div>

      {/* Floating fixed player at the bottom */}
      <PlayerBar room={room} currentUser={currentUser} />
    </div>
  );
}
