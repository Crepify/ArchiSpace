"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { Lock, Share2, Clock, AlertTriangle } from "lucide-react";

type ShareItem = {
  type: string;
  title: string;
  body: string;
};

type SharePayload = {
  title: string;
  items: ShareItem[];
  created_at?: string;
  expires_at?: string | null;
};

export default function SharePage() {
  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState<SharePayload | null>(null);

  useEffect(() => {
    let active = true;
    const loadShare = async () => {
      setLoading(true);
      try {
        const token = window.location.hash.replace(/^#/, "").trim();
        if (!/^[0-9a-f]{64}$/i.test(token)) {
          if (active) setPayload(null);
          return;
        }
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase.rpc("read_archispace_share", {
          p_token: token.toLowerCase(),
        });
        if (!active) return;
        if (error || !data) {
          setPayload(null);
        } else {
          setPayload(data as SharePayload);
        }
      } catch {
        if (active) setPayload(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadShare();
    window.addEventListener("hashchange", loadShare);
    return () => {
      active = false;
      window.removeEventListener("hashchange", loadShare);
    };
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-5 pb-28 pt-32 sm:pt-36">
      <div className="rounded-4xl border border-white/10 bg-panel p-7 sm:p-10">
        {loading ? (
          <div className="py-12 text-center font-mono text-xs tracking-[0.26em] text-white/45">
            VERIFYING SHARE CAPABILITY…
          </div>
        ) : !payload ? (
          <div className="py-10 text-center">
            <AlertTriangle size={28} className="mx-auto text-amber-400" />
            <h1 className="mt-4 text-2xl font-semibold">This shared window is closed.</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-mist">
              The share link may be missing its secret token, expired, or revoked by Archit. Read-only shares never grant access to the rest of ArchiSpace.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-medium text-black transition hover:brightness-110"
            >
              Return to ArchiSpace
            </Link>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-5">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-accent">
                  <Share2 size={13} /> READ-ONLY SNAPSHOT · SHARED BY ARCHIT
                </p>
                <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{payload.title}</h1>
              </div>
              {payload.expires_at && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-3 py-1 font-mono text-[11px] text-white/55">
                  <Clock size={12} className="text-accent" /> Expires {new Date(payload.expires_at).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="mt-6 space-y-4">
              {payload.items.map((item, idx) => (
                <article key={idx} className="rounded-3xl border border-white/10 bg-black/35 p-5">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-accent">{item.type.toUpperCase()}</span>
                  <h2 className="mt-1.5 text-lg font-semibold">{item.title}</h2>
                  <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-white/75">
                    {item.body}
                  </pre>
                </article>
              ))}
            </div>

            <p className="mt-6 flex items-center gap-2 text-xs text-white/40">
              <Lock size={13} /> Fixed snapshot — private workspace records remain locked.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
