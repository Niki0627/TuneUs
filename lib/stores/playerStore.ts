import { create } from "zustand";
import { Song, RoomState, QueueTrack, PresenceState } from "@/types";

interface PlayerStore {
  roomState: RoomState | null;
  queue: QueueTrack[];
  presence: PresenceState[];
  autoplay: boolean;
  // Local playback
  playerReady: boolean;
  localPosition: number; // ms, updated every second by ticker
  // Playback control actions
  togglePlay?: () => void;
  skip?: () => void;
  seekTo?: (ms: number) => void;
  
  setRoomState: (state: RoomState) => void;
  setQueue: (queue: QueueTrack[]) => void;
  setPresence: (presence: PresenceState[]) => void;
  setAutoplay: (autoplay: boolean) => void;
  setPlayerReady: (ready: boolean) => void;
  setLocalPosition: (ms: number) => void;
  setPlaybackActions: (actions: { togglePlay: () => void; skip: () => void; seekTo: (ms: number) => void }) => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  roomState: null,
  queue: [],
  presence: [],
  autoplay: true,
  playerReady: false,
  localPosition: 0,
  togglePlay: undefined,
  skip: undefined,
  seekTo: undefined,
  setRoomState: (roomState) => set({ roomState }),
  setQueue: (queue) => set({ queue }),
  setPresence: (presence) => set({ presence }),
  setAutoplay: (autoplay) => set({ autoplay }),
  setPlayerReady: (playerReady) => set({ playerReady }),
  setLocalPosition: (localPosition) => set({ localPosition }),
  setPlaybackActions: (actions) => set({ togglePlay: actions.togglePlay, skip: actions.skip, seekTo: actions.seekTo }),
}));
