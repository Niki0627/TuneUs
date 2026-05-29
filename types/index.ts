export type Profile = {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
};

export type Room = {
  id: string;
  name: string;
  code: string;
  owner_id: string;
  created_at: string;
};

export type RoomMember = {
  id: string;
  room_id: string;
  user_id: string;
  role: "owner" | "member";
  joined_at: string;
  profile?: Profile;
};

export type Song = {
  id: string;            // YouTube video ID
  title: string;
  artist: string;
  thumbnail: string;
  duration_ms: number;
  source_url: string;   // https://youtube.com/watch?v=...
};

export type RoomState = {
  room_id: string;
  current_song: Song | null;
  position_ms: number;
  is_playing: boolean;
  updated_by: string | null;
  updated_at: string;
};

export type QueueTrack = {
  id: string;
  room_id: string;
  song: Song;
  added_by: string;
  position: number;
  votes: number;
  created_at: string;
  profile?: Profile;
};

export type Message = {
  id: string;
  room_id: string;
  user_id: string;
  content: string;
  reply_to: string | null;
  created_at: string;
  profile?: Profile;
  replied_message?: Message;
};

export type Memory = {
  id: string;
  room_id: string;
  song: Song;
  note: string | null;
  created_by: string;
  created_at: string;
  profile?: Profile;
};

export type PresenceState = {
  user_id: string;
  username: string;
  avatar_url: string | null;
  status: "listening" | "away" | "typing" | "offline";
  online_at: string;
};

export type YouTubeSearchResult = {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  duration?: string;
};
