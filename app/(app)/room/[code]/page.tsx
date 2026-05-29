import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import RoomClient from "@/components/room/RoomClient";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return {
    title: `Room ${code} — TuneUs`,
    description: "A private listening room on TuneUs.",
  };
}

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get room
  const { data: room } = await supabase
    .from("rooms")
    .select("*")
    .eq("code", code.toUpperCase())
    .single();

  if (!room) notFound();

  // Get user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Get all members with profiles
  let { data: members } = await supabase
    .from("room_members")
    .select("*, profile:profiles(*)")
    .eq("room_id", room.id);

  // Ensure user is a member (auto-join via link)
  const isMember = members?.some((m) => m.user_id === user.id);
  if (!isMember) {
    const { data: newMember } = await supabase
      .from("room_members")
      .insert({ room_id: room.id, user_id: user.id, role: "member" })
      .select("*, profile:profiles(*)")
      .single();
    if (newMember) {
      members = [...(members ?? []), newMember];
    }
  }

  // Get current room state
  const { data: roomState } = await supabase
    .from("room_state")
    .select("*")
    .eq("room_id", room.id)
    .single();

  // Get queue
  const { data: queue } = await supabase
    .from("queue_tracks")
    .select("*, profile:profiles(*)")
    .eq("room_id", room.id)
    .order("position", { ascending: true });

  // Get last 50 messages
  const { data: messages } = await supabase
    .from("messages")
    .select("*, profile:profiles(*)")
    .eq("room_id", room.id)
    .order("created_at", { ascending: true })
    .limit(50);

  // Get user's joined rooms for left sidebar
  const { data: memberRooms } = await supabase
    .from("room_members")
    .select("room_id")
    .eq("user_id", user.id);

  const userRoomIds = memberRooms?.map((mr) => mr.room_id) ?? [];
  let userRooms: any[] = [];
  if (userRoomIds.length > 0) {
    const { data } = await supabase
      .from("rooms")
      .select("*")
      .in("id", userRoomIds);
    
    if (data) {
      const countsPromises = data.map(async (r) => {
        const { count } = await supabase
          .from("room_members")
          .select("*", { count: "exact", head: true })
          .eq("room_id", r.id);
        return { ...r, member_count: count ?? 0 };
      });
      userRooms = await Promise.all(countsPromises);
    }
  }

  return (
    <RoomClient
      room={room}
      currentUser={profile!}
      initialMembers={members ?? []}
      initialRoomState={roomState}
      initialQueue={queue ?? []}
      initialMessages={messages ?? []}
      userRooms={userRooms}
    />
  );
}
