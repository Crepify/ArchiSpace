"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export function useDeskRealtime(onRemoteGlyphPing?: (senderCity?: string) => void) {
  const [onlineCount, setOnlineCount] = useState(1);
  const [lastPingLabel, setLastPingLabel] = useState<string | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const cbRef = useRef(onRemoteGlyphPing);
  cbRef.current = onRemoteGlyphPing;

  useEffect(() => {
    let mounted = true;
    const supabase = getSupabaseBrowserClient();
    const sessionKey = `visitor-${Math.random().toString(36).slice(2, 9)}`;

    const channel = supabase.channel("archispace-desk-live", {
      config: {
        presence: { key: sessionKey },
        broadcast: { self: false },
      },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        if (!mounted) return;
        const state = channel.presenceState();
        const keys = Object.keys(state);
        setOnlineCount(Math.max(1, keys.length));
      })
      .on("broadcast", { event: "glyph_ping" }, (msg) => {
        if (!mounted) return;
        const tag = (msg?.payload as { from?: string } | undefined)?.from || "Remote visitor";
        setLastPingLabel(`Glyph pinged · ${tag}`);
        cbRef.current?.(tag);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ joinedAt: new Date().toISOString() });
        }
      });

    channelRef.current = channel;

    return () => {
      mounted = false;
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, []);

  const broadcastGlyphPing = useCallback(async (from = "Desk Visitor") => {
    setLastPingLabel("Glyph wave sent");
    if (!channelRef.current) return;
    try {
      await channelRef.current.send({
        type: "broadcast",
        event: "glyph_ping",
        payload: { from, ts: Date.now() },
      });
    } catch {
      // ignore transient realtime socket errors
    }
  }, []);

  return { onlineCount, lastPingLabel, broadcastGlyphPing };
}
