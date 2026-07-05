# TuneUs 🎵 — Listen Together. Stay Together.

Project maintained by Potrinathan and Nikila

TuneUs is a private music-sharing platform that enables partners, friends, and families to experience music together in real time. Unlike traditional utility-focused streaming setups, TuneUs focuses on shared listening spaces, emotional connection, collaborative queue building, real-time interaction, and lasting music memories.

---

## ✨ Features

- **🔄 Synced Real-Time Playback:** Seamlessly synchronized listening sessions powered by the YouTube IFrame Player API. When one user plays, pauses, or seeks, the room state updates instantly for everyone.
- **🎨 Premium Overhauled UI:** Overhauled page design with a custom left sidebar (navigation, user rooms lists, and live waveform badges), visual playing deck card, CSS-grid queue manager, and Discord-style chat bubble channels.
- **📝 Collaborative Queue & Play Next:** Search YouTube directly or paste direct links. Choose to play tracks next (shifting queue items dynamically) or queue normally. Supports interactive click-to-play control triggers.
- **🪄 Autoplay & Endless Recommendations:** Autoplay select related tracks when the queue finishes. Custom recommendation deck automatically updates suggestions from a local pool, keeping exactly 5 suggestions filled at all times.
- **✍️ Tune Notes (Timestamp Pinned):** Post short note alerts attached to specific timestamps of the active song. Clicking a note seeks the media player to that exact moment in sync for all listeners in the room.
- **💬 Real-Time Chat & Presence:** Discord/Slack-style messaging with inline replies, custom hover emoji reactions, typing indicators, and equalized active member waveforms.
- **💜 Music Memories:** Save playing songs to a shared vertical memories timeline, storing favorite timestamps automatically.
- **🛡️ API Fallbacks & Hydration Fixes:** Gracefully handles YouTube 429 quota limits by enabling direct URL pastes and falling back to a static backup playlist. Built timezone-safe client-side rendering hooks to avoid hydration mismatches.

---

## 🛠️ Technology Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** CSS Variables + Custom Tailwind CSS Utilities
- **Database, Auth & Realtime:** [Supabase](https://supabase.com/)
  - **PostgreSQL Database** for structured storage
  - **Supabase Auth** (Google, GitHub, and Magic Links)
  - **Realtime Channels** for playback sync, queue updates, and messaging
  - **Supabase Presence** for tracking active room member states
- **State Management:** [Zustand](https://github.com/pmndrs/zustand) (Client-side player state)
- **Icons:** [Lucide React](https://lucide.dev/)

---

## 🚀 Setup & Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Potri2357/TuneUs.git
cd TuneUs
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
NEXT_PUBLIC_YOUTUBE_API_KEY=your-youtube-data-api-v3-key
```

> **Note:** The YouTube Data API v3 key is used for client-side search requests. We recommend restricting the API key to your specific domain (including `localhost:3000/*`) inside the Google Cloud Console.

### 4. Apply the Database Schema

1. Go to your [Supabase Dashboard](https://supabase.com).
2. Open the **SQL Editor** for your project.
3. Copy the contents of [`supabase/schema.sql`](file:///Users/potrinathanpm/Projects/TuneUs/supabase/schema.sql) and run it. This creates:
   - Tables: `profiles`, `rooms`, `room_members`, `room_state`, `queue_tracks`, `messages`, `memories`
   - Row-Level Security (RLS) policies
   - A trigger to auto-create user profiles upon signup
   - Realtime replication settings for room state, chat, and queue updates.

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## 📐 Database Schema Overview

```mermaid
erDiagram
    profiles ||--o{ rooms : owns
    profiles ||--o{ room_members : member_of
    rooms ||--o{ room_members : contains
    rooms ||--|| room_state : has
    rooms ||--o{ queue_tracks : holds
    rooms ||--o{ messages : contains
    rooms ||--o{ memories : stores
    profiles ||--o{ queue_tracks : adds
    profiles ||--o{ messages : sends
    profiles ||--o{ memories : saves
```

- **`profiles`:** Extends Supabase auth system, tracking avatars, usernames, and bios. Includes unique username protection.
- **`rooms`:** Represents individual listening spaces identified by a unique 6-character alphanumeric join code.
- **`room_members`:** Junction table linking users to rooms.
- **`room_state`:** Syncs current track data, play status, elapsed playback duration (`position_ms`), and the ID of the last user who updated the state.
- **`queue_tracks`:** Upvoted/downvoted tracks pending playback in a room.
- **`messages`:** In-room chat history.
- **`memories`:** Permanent bookmarks of songs saved in a room.

---

## 🔒 Row-Level Security (RLS) Highlights

To ensure strict privacy:

- **Profiles:** Anyone can read public profiles; users can only update their own profile.
- **Rooms:** Public rooms can be selected by any authenticated user by code (allowing links/code joining), but detailed actions inside require membership.
- **Room State & Queue:** Only active room members can query, insert, or update playback status.
- **Messages & Memories:** Read and write permissions are strictly limited to active room members.
