"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  Users,
  Rocket,
  Server,
  Send,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  GitBranch,
  ShieldAlert,
} from "lucide-react";
import { triggerArchitectureInspector } from "./ArchitectureInspectorModal";

type Props = {
  onInspectArchitecture?: (projectId: string) => void;
};

const CREW_BUILDS = [
  {
    id: "civiceye",
    tag: "FLAGSHIP · LIVE PLATFORM",
    title: "CivicEye & Amrita Eye",
    summary:
      "Community-verified civic & campus issue platform with CivicLENS vision AI, QR phone-to-desktop photo sync, and 3-confirm consensus promotion.",
    lesson: "Service-oriented architecture + SVG fallback map keeps the core loop alive even without third-party keys.",
  },
  {
    id: "metrik",
    tag: "SIH 2026 · MINISTRY OF CONSUMER AFFAIRS",
    title: "MetrikAI (SIH26036)",
    summary:
      "Legal Metrology verification workflow with FastAPI serial-plate OCR, expiry-prioritised officer queues, and QR-verifiable digital certificates.",
    lesson: "Engineered around real field constraints: client ≤1200px JPEG guards, /health pre-warm, and statutory officer sign-off.",
  },
  {
    id: "agripulse",
    tag: "NEXHACK 2.0 · IITM DELHI POST-MORTEM",
    title: "AgriPulse",
    summary:
      "Shortlisted national hackathon prototype uniting leaf disease triage and a crop marketplace — plus our candid post-mortem on rural trust & scope.",
    lesson: "Taught us our #1 rule: challenge assumptions with mentors, solve trust edge-cases first, and keep v1 scope razor-sharp.",
  },
];

export default function CrewLabSection({ onInspectArchitecture }: Props) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [role, setRole] = useState("Hackathon Teammate");
  const [interest, setInterest] = useState("CivicEye");
  const [pitch, setPitch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("submit_collab_invite", {
        p_name: name,
        p_contact: contact,
        p_role: role,
        p_interest: interest,
        p_pitch: pitch,
      });
      if (error) throw error;
      setFeedback({
        ok: true,
        text: "Sent straight to Archit's private Owner Console inbox! Expect a reply via your contact handle.",
      });
      setName("");
      setContact("");
      setPitch("");
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Could not send invite right now.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="crew" className="mx-auto max-w-6xl scroll-mt-28 px-5 pb-24">
      <div className="overflow-hidden rounded-4xl border border-white/10 bg-[radial-gradient(650px_260px_at_0%_0%,rgba(99,242,166,0.09),transparent_70%),#0b0d0c] p-6 sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-7">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.28em] text-accent">
              <Users size={14} /> 404 ERROR FOUND · CO-BUILDER LAB
            </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Built with friends. Aimed at a real startup.
              </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-mist">
              <b className="text-white/90">404 Error Found</b> is the team and startup dream I build alongside my close friends and co-builders — shipping national hackathon systems, pressure-testing ideas in the real world, and documenting every architectural lesson honestly.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2 font-mono text-[10.5px] tracking-[0.18em] text-accent">
            <Rocket size={13} /> OPEN TO HACKATHONS &amp; MENTORS
          </span>
        </div>

        {/* Shared Crew Builds + Honest Engineering Post-Mortems */}
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {CREW_BUILDS.map((b, idx) => (
            <motion.article
              key={b.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
              className="flex flex-col justify-between rounded-3xl border border-white/10 bg-black/40 p-5"
            >
              <div>
                <p className="font-mono text-[9.5px] tracking-[0.2em] text-accent">{b.tag}</p>
                <h3 className="mt-2 text-lg font-semibold">{b.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-mist">{b.summary}</p>
                <div className="mt-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11.5px] leading-relaxed text-white/75">
                  <span className="inline-flex items-center gap-1 font-mono text-[9.5px] text-sky2">
                    {b.id === "agripulse" ? <ShieldAlert size={11} /> : <GitBranch size={11} />} ARCHITECTURE TAKEAWAY
                  </span>
                  <p className="mt-1">{b.lesson}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onInspectArchitecture ? onInspectArchitecture(b.id) : triggerArchitectureInspector(b.id)
                }
                className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-white/85 transition hover:border-accent/50 hover:text-accent"
              >
                <Server size={12} className="text-accent" /> Under the Hood
              </button>
            </motion.article>
          ))}
        </div>

        {/* Supabase-Backed Co-Builder / Mentor Invite Form */}
        <div className="mt-8 grid gap-6 rounded-3xl border border-white/10 bg-black/50 p-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.22em] text-accent">
              <Sparkles size={12} /> COLLABORATION &amp; MENTORSHIP INBOX
            </p>
            <h3 className="mt-2 text-xl font-semibold">
              Want to team up for a hackathon, review an architecture, or build together?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-mist">
              Drop a quick note below. Submissions are stored privately in Supabase behind Row Level Security — nobody else can read them, and they land directly inside Archit&apos;s <span className="font-mono text-white/80">/owner</span> console.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 lg:col-span-7">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs text-white placeholder-white/35 outline-none focus:border-accent"
              />
              <input
                required
                minLength={3}
                maxLength={120}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="GitHub / Email / Discord / LinkedIn"
                className="rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs text-white placeholder-white/35 outline-none focus:border-accent"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-2xl border border-white/12 bg-black/70 px-4 py-2.5 text-xs text-white outline-none focus:border-accent"
              >
                <option value="Hackathon Teammate">Hackathon Teammate</option>
                <option value="Startup Co-Builder">Startup Co-Builder</option>
                <option value="Mentor / Architecture Feedback">Mentor / Architecture Feedback</option>
                <option value="AI / ML Research Collab">AI / ML Research Collab</option>
              </select>

              <select
                value={interest}
                onChange={(e) => setInterest(e.target.value)}
                className="rounded-2xl border border-white/12 bg-black/70 px-4 py-2.5 text-xs text-white outline-none focus:border-accent"
              >
                <option value="CivicEye / Amrita Eye">CivicEye / Amrita Eye</option>
                <option value="MetrikAI">MetrikAI</option>
                <option value="PyTorch MIL / AI Training">PyTorch MIL / AI Training</option>
                <option value="New 404 Error Found Build">New 404 Error Found Build</option>
              </select>
            </div>

            <textarea
              required
              minLength={10}
              maxLength={1200}
              rows={3}
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              placeholder="Tell me what you're building, which hackathon you're eyeing, or any architectural feedback…"
              className="w-full rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs leading-relaxed text-white placeholder-white/35 outline-none focus:border-accent"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              {feedback ? (
                <p
                  className={`inline-flex items-center gap-1.5 text-xs ${
                    feedback.ok ? "text-accent" : "text-red-300"
                  }`}
                >
                  {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  <span>{feedback.text}</span>
                </p>
              ) : (
                <span className="font-mono text-[10px] text-white/40">
                  PROTECTED BY SUPABASE RLS · NO PUBLIC SPAM WALL
                </span>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
              >
                <Send size={13} /> {submitting ? "Sending…" : "Send to 404 Error Found"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
