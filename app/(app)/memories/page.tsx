import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import MemoriesClient from "@/components/memories/MemoriesClient";

export const metadata = {
  title: "Memories — TuneUs",
  description: "Your shared music memories — a timeline of songs and moments.",
};

export default async function MemoriesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get all rooms user is in
  const { data: memberRows } = await supabase
    .from("room_members")
    .select("room_id")
    .eq("user_id", user.id);

  const roomIds = (memberRows ?? []).map((r: any) => r.room_id);

  // Get memories across all rooms
  const { data: memories } = roomIds.length > 0
    ? await supabase
        .from("memories")
        .select("*, profile:profiles(*), room:rooms(name, code)")
        .in("room_id", roomIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  return <MemoriesClient memories={memories ?? []} />;
}
