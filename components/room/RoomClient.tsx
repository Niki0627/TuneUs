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

interface Props {
  room: Room;
  currentUser: Profile;
  initialMembers: (RoomMember & { profile: Profile })[];
  initialRoomState: RoomState | null;
  initialQueue: (QueueTrack & { profile: Profile })[];
  initialMessages: (Message & { profile: Profile })[];
}

export default function RoomClient({
  room,
  currentUser,
  initialMembers,
  initialRoomState,
  initialQueue,
  initialMessages,
}: Props) {
  const supabase = createClient();
  const { setRoomState, setQueue, setPresence } = usePlayerStore();
  const channelRef = useRef<any>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [activeTab, setActiveTab] = useState<"queue" | "notes" | "chat">("queue");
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

  // Default layout (rendered during SSR or on Desktop)
  const renderDesktopLayout = () => (
    <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
      {/* Left: Player + Queue */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          overflow: "hidden",
          borderRight: "1px solid var(--color-border)",
        }}
      >
        <PlayerBar room={room} currentUser={currentUser} />
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <QueuePanel room={room} currentUser={currentUser} />
          <div style={{ width: 1, background: "var(--color-border)", flexShrink: 0 }} />
          <TuneNotesPanel room={room} currentUser={currentUser} />
        </div>
      </div>

      {/* Right: Chat + Members */}
      <div
        style={{
          width: 360,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <MemberList />
        <ChatPanel
          room={room}
          currentUser={currentUser}
          initialMessages={initialMessages}
        />
      </div>
    </div>
  );

  // Mobile layout: Stacked player with tabs for Queue / Lyrics / Chat
  const renderMobileLayout = () => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
      {/* Mobile Player */}
      <PlayerBar room={room} currentUser={currentUser} />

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
            borderBottom: activeTab === "queue" ? "2px solid var(--color-violet-500)" : "2px solid transparent",
            background: "transparent",
            borderLeft: "none",
            borderRight: "none",
            borderTop: "none",
            cursor: "pointer",
            transition: "all 0.2s var(--ease-smooth)",
            outline: "none",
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
            borderBottom: activeTab === "notes" ? "2px solid var(--color-violet-500)" : "2px solid transparent",
            background: "transparent",
            borderLeft: "none",
            borderRight: "none",
            borderTop: "none",
            cursor: "pointer",
            transition: "all 0.2s var(--ease-smooth)",
            outline: "none",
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
            borderBottom: activeTab === "chat" ? "2px solid var(--color-violet-500)" : "2px solid transparent",
            background: "transparent",
            borderLeft: "none",
            borderRight: "none",
            borderTop: "none",
            cursor: "pointer",
            transition: "all 0.2s var(--ease-smooth)",
            outline: "none",
          }}
        >
          Chat & Users
        </button>
      </div>

      {/* Tab Panels */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", position: "relative" }}>
        {activeTab === "queue" && (
          <div style={{ display: "flex", flex: 1, flexDirection: "column", height: "100%" }}>
            <QueuePanel room={room} currentUser={currentUser} />
          </div>
        )}
        {activeTab === "notes" && (
          <div style={{ display: "flex", flex: 1, flexDirection: "column", height: "100%" }}>
            <TuneNotesPanel room={room} currentUser={currentUser} />
          </div>
        )}
        {activeTab === "chat" && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              height: "100%",
              overflow: "hidden",
            }}
          >
            {/* Horizontal or smaller MemberList on top of Chat on mobile */}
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
        height: "calc(100vh - 53px)",
        overflow: "hidden",
      }}
    >
      <RoomHeader room={room} />

      {!mounted || !isMobile ? renderDesktopLayout() : renderMobileLayout()}
    </div>
  );
}
