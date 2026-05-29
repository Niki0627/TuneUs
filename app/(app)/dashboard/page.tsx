import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DashboardClient from "@/components/dashboard/DashboardClient";

export const metadata = {
  title: "Dashboard — TuneUs",
  description: "Your TuneUs rooms and recent listening sessions.",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Fetch rooms the user is a member of
  const { data: memberRows } = await supabase
    .from("room_members")
    .select("room_id, role, rooms(id, name, code, created_at, owner_id)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: false });

  const rooms = (memberRows ?? [])
    .map((r: any) => ({ ...r.rooms, role: r.role }))
    .filter(Boolean);

  return <DashboardClient rooms={rooms} userId={user.id} />;
}
