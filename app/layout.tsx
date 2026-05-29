import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "TuneUs — Listen Together. Stay Together.",
  description:
    "TuneUs is a private music-sharing platform that enables friends and partners to experience music together in real time. Synchronized listening, shared queues, and music memories.",
  keywords: ["music", "shared listening", "synchronized playback", "couples", "friends", "playlist"],
  openGraph: {
    title: "TuneUs — Listen Together. Stay Together.",
    description: "Experience music together in real time. Share queues, chat, and build music memories.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "var(--color-surface-2)",
              border: "1px solid var(--color-border)",
              color: "var(--color-text-primary)",
            },
          }}
        />
      </body>
    </html>
  );
}
