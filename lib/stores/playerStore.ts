import { create } from "zustand";
import { Song, RoomState, QueueTrack, PresenceState } from "@/types";

interface PlayerStore {
  roomState: RoomState | null;
  queue: QueueTrack[];
  presence: PresenceState[];
  // Local playback
  playerReady: boolean;
  localPosition: number; // ms, updated every second by ticker
  setRoomState: (state: RoomState) => void;
  setQueue: (queue: QueueTrack[]) => void;
  setPresence: (presence: PresenceState[]) => void;
  setPlayerReady: (ready: boolean) => void;
  setLocalPosition: (ms: number) => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  roomState: null,
  queue: [],
  presence: [],
  playerReady: false,
  localPosition: 0,
  setRoomState: (roomState) => set({ roomState }),
  setQueue: (queue) => set({ queue }),
  setPresence: (presence) => set({ presence }),
  setPlayerReady: (playerReady) => set({ playerReady }),
  setLocalPosition: (localPosition) => set({ localPosition }),
}));
