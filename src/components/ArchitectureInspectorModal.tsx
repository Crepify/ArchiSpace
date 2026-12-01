"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PROJECT_ARCHITECTURES } from "@/data/architecture";
import {
  Activity,
  ArrowRight,
  Code2,
  ExternalLink,
  Server,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";

export const INSPECT_ARCH_EVENT = "archispace:inspect-architecture";

export function triggerArchitectureInspector(projectId: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<string>(INSPECT_ARCH_EVENT, { detail: projectId }));
  }
}

type Props = {
  projectId?: string | null;
  onClose?: () => void;
};

export default function ArchitectureInspectorModal({ projectId: controlledId, onClose }: Props) {
  const [internalId, setInternalId] = useState<string | null>(null);
  const projectId = controlledId !== undefined ? controlledId : internalId;
  const close = () => {
    if (onClose) onClose();
    setInternalId(null);
  };

  useEffect(() => {
    const onOpen = (e: Event) => {
      const ce = e as CustomEvent<string>;
      if (ce.detail) setInternalId(ce.detail);
    };
    window.addEventListener(INSPECT_ARCH_EVENT, onOpen);
    return () => window.removeEventListener(INSPECT_ARCH_EVENT, onOpen);
  }, []);

  const arch = projectId ? PROJECT_ARCHITECTURES[projectId] : null;
  const [selectedStage, setSelectedStage] = useState(0);
  const [pinging, setPinging] = useState(false);
  const [latencies, setLatencies] = useState<number[]>([]);
  const [pingStatus, setPingStatus] = useState<string | null>(null);

  useEffect(() => {
    setSelectedStage(0);
    setLatencies([]);
    setPingStatus(null);
  }, [projectId]);

  useEffect(() => {
    if (!projectId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (onClose) onClose();
        setInternalId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [projectId, onClose]);

  const runLivePing = async () => {
    if (!arch?.pingUrl) return;
    setPinging(true);
    setPingStatus("Measuring live round-trip latency…");
    const samples: number[] = [];
    try {
      for (let i = 0; i < 3; i++) {
        const t0 = performance.now();
        await fetch(arch.pingUrl, {
          method: "GET",
          mode: arch.pingUrl.startsWith("http") ? "no-cors" : "same-origin",
          cache: "no-store",
        });
        const dt = Math.max(1, Math.round(performance.now() - t0));
        samples.push(dt);
        setLatencies([...samples]);
      }
      const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
      setPingStatus(`Reachable · 3-probe avg ${avg} ms (min ${Math.min(...samples)} ms)`);
    } catch {
      setPingStatus("Endpoint unreachable from current network.");
    } finally {
      setPinging(false);
    }
  };

  return (
    <AnimatePresence>
      {arch && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
          className="fixed inset-0 z-[65] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`${arch.projectTitle} Backend Architecture Inspector`}
        >
          <motion.div
            initial={{ scale: 0.94, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-4xl border border-white/15 bg-[#0a0f0d] p-6 shadow-2xl sm:p-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-accent">
                  <Server size={13} /> UNDER THE HOOD · BACKEND ARCHITECTURE &amp; DATA FLOW
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
                  {arch.projectTitle}
                </h2>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-mist">{arch.summary}</p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close architecture inspector"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
              >
                <X size={16} />
              </button>
            </div>

            {/* Tech Stack Badges + Repo Link */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {arch.stackBadges.map((b) => (
                  <span
                    key={b}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[10.5px] text-white/75"
                  >
                    {b}
                  </span>
                ))}
              </div>
              <a
                href={arch.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent/10 px-3.5 py-1.5 text-xs font-medium text-accent hover:bg-accent/20"
              >
                Inspect GitHub Source <ExternalLink size={12} />
              </a>
            </div>

            {/* Interactive 4-Stage Request Flow Pipeline */}
            <div className="mt-6">
              <p className="font-mono text-[10px] tracking-[0.22em] text-white/45">
                CLICK ANY PIPELINE STAGE TO INSPECT LAYER RESPONSIBILITIES
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-4">
                {arch.nodes.map((node, i) => {
                  const active = selectedStage === i;
                  return (
                    <button
                      key={node.stage}
                      type="button"
                      onClick={() => setSelectedStage(i)}
                      className={`relative rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? "border-accent/60 bg-accent/[0.11]"
                          : "border-white/10 bg-black/40 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[9.5px] tracking-[0.16em] text-accent">
                        <span>{node.stage}</span>
                        {i < arch.nodes.length - 1 && (
                          <ArrowRight size={11} className="hidden text-white/30 sm:inline" />
                        )}
                      </div>
                      <h3 className="mt-1.5 text-xs font-semibold text-white">{node.title}</h3>
                      <p className="mt-1 font-mono text-[10px] text-white/45">{node.tech}</p>
                    </button>
                  );
                })}
              </div>

              {/* Selected Stage Detail Box */}
              <div className="mt-3 rounded-2xl border border-accent/25 bg-black/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] font-semibold text-accent">
                    {arch.nodes[selectedStage].stage} — {arch.nodes[selectedStage].title}
                  </span>
                  <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] text-sky2">
                    {arch.nodes[selectedStage].tech}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/80">
                  {arch.nodes[selectedStage].detail}
                </p>
              </div>
            </div>

            {/* Schema / Domain Invariant + Live Ping Grid */}
            <div className="mt-6 grid gap-4 md:grid-cols-12">
              <div className="rounded-3xl border border-white/10 bg-black/55 p-4 md:col-span-7">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-accent">
                  <Code2 size={13} /> {arch.schemaTitle.toUpperCase()}
                </p>
                <pre className="mt-2.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-white/80">
                  {arch.schemaCode}
                </pre>
              </div>

              <div className="flex flex-col justify-between space-y-4 rounded-3xl border border-white/10 bg-black/45 p-4 md:col-span-5">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-sky2">
                    <Activity size={13} /> LIVE LATENCY TELEMETRY
                  </p>
                  <p className="mt-1 font-mono text-xs text-white/85">{arch.pingLabel}</p>

                  {arch.pingUrl ? (
                    <div className="mt-3">
                      <button
                        type="button"
                        disabled={pinging}
                        onClick={runLivePing}
                        className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
                      >
                        <Zap size={13} /> {pinging ? "Pinging…" : "Run 3× Live Ping"}
                      </button>

                      {latencies.length > 0 && (
                        <div className="mt-3 flex items-end gap-2">
                          {latencies.map((ms, i) => (
                            <div
                              key={i}
                              className="flex-1 rounded-xl border border-white/10 bg-black/60 p-2 text-center"
                            >
                              <div className="font-mono text-[9px] text-white/40">PROBE #{i + 1}</div>
                              <div className="mt-0.5 font-mono text-sm font-bold text-accent">{ms} ms</div>
                            </div>
                          ))}
                        </div>
                      )}
                      {pingStatus && <p className="mt-2 font-mono text-[11px] text-white/65">{pingStatus}</p>}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-white/50">
                      Offline hackathon build — preserved here as an architectural case study.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-xs leading-relaxed text-mist">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-accent">
                    <ShieldCheck size={12} /> DESIGN TAKEAWAY
                  </span>
                  <p className="mt-1">{arch.engineeringNote}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
