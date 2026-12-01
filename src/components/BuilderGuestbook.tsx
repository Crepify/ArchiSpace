"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Hash, Send, Terminal } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export type GuestbookEntry = {
  id: string;
  handle: string;
  role_badge: string;
  message: string;
  sig_hash: string;
  created_at: string;
};

export const GUESTBOOK_REFRESH_EVENT = "archispace:guestbook-refresh";

export default function BuilderGuestbook() {
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [handle, setHandle] = useState("");
  const [badge, setBadge] = useState("Builder");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data } = await supabase
      .from("archispace_guestbook")
      .select("id, handle, role_badge, message, sig_hash, created_at")
      .eq("approved", true)
      .order("created_at", { ascending: false })
      .limit(12);
    if (Array.isArray(data)) {
      setEntries(data as GuestbookEntry[]);
    }
  }, []);

  useEffect(() => {
    void loadEntries();
    const onRefresh = () => void loadEntries();
    window.addEventListener(GUESTBOOK_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(GUESTBOOK_REFRESH_EVENT, onRefresh);
  }, [loadEntries]);

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handle.trim() || !message.trim()) return;
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const formattedHandle = handle.trim().startsWith("@") ? handle.trim() : `@${handle.trim()}`;
      const { error } = await supabase.rpc("sign_archispace_guestbook", {
        p_handle: formattedHandle,
        p_message: message.trim(),
        p_badge: badge.trim() || "Builder",
      });
      if (error) throw error;
      setMessage("");
      setStatusMsg("Signed! Hash committed to archispace_guestbook.");
      await loadEntries();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Could not sign right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="guestbook" className="relative mx-auto max-w-6xl scroll-mt-28 px-5 py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.55 }}
        className="rounded-4xl border border-white/10 bg-panel p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.28em] text-accent">
              BUILDER TELEMETRY WALL · CRYPTOGRAPHIC GUESTBOOK
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Leave a 1-line trace on the desk.
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-[10.5px] text-sky2">
            <Terminal size={12} /> or run: <code>sign &quot;hello!&quot; --from @you</code> in Ctrl+K
          </span>
        </div>

        {/* Sign Form */}
        <form onSubmit={handleSign} className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="@handle or name"
            maxLength={40}
            required
            className="rounded-2xl border border-white/10 bg-black/45 px-4 py-2.5 font-mono text-xs text-white outline-none focus:border-accent sm:col-span-3"
          />
          <select
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            className="rounded-2xl border border-white/10 bg-black/45 px-3.5 py-2.5 font-mono text-xs text-white/85 outline-none focus:border-accent sm:col-span-2"
          >
            <option value="Builder">Builder</option>
            <option value="Backend / ML">Backend / ML</option>
            <option value="Amrita Student">Amrita Student</option>
            <option value="Recruiter">Recruiter</option>
            <option value="Founder">Founder</option>
          </select>
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Drop a quick note about the 3D desk, ML lab, or projects..."
            maxLength={240}
            required
            className="rounded-2xl border border-white/10 bg-black/45 px-4 py-2.5 text-xs text-white outline-none focus:border-accent sm:col-span-5"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-accent px-4 py-2.5 font-mono text-xs font-bold text-black transition hover:brightness-110 disabled:opacity-50 sm:col-span-2"
          >
            <Send size={13} /> {submitting ? "Signing..." : "Sign Wall"}
          </button>
        </form>

        {statusMsg && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-accent">
            <CheckCircle2 size={12} /> {statusMsg}
          </p>
        )}

        {/* Entries Grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
          {entries.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-3xl border border-white/10 bg-black/35 p-4"
            >
              <p className="text-xs leading-relaxed text-white/85">&ldquo;{item.message}&rdquo;</p>
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[10px]">
                <div className="truncate">
                  <span className="font-semibold text-accent">{item.handle}</span>
                  <span className="ml-1.5 text-white/45">· {item.role_badge}</span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-0.5 text-white/35">
                  <Hash size={10} />
                  {item.sig_hash}
                </span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
