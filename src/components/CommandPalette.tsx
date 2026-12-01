"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  Home,
  Award,
  Calculator,
  Lock,
  FileText,
  Laptop,
  Smartphone,
  Headphones,
  Cpu,
  ExternalLink,
  Clock,
  Terminal,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { PRINT_JOBS, dispatchDeskCommand } from "@/lib/desk-events";
import { computeAttendanceAdvice } from "@/lib/amrita-grading";
import { getLiveScheduleStatus } from "@/data/timetable";

type ActionItem = {
  id: string;
  group: "Navigate" | "3D Desk Hardware" | "Credentials & Links";
  title: string;
  subtitle: string;
  keywords: string;
  icon: LucideIcon;
  run: () => void;
};

export const OPEN_PALETTE_EVENT = "archispace:open-command-palette";

export function triggerCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
  }
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_PALETTE_EVENT, onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_PALETTE_EVENT, onCustomOpen);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const runOnDesk = (fn: () => void) => {
    setOpen(false);
    if (pathname !== "/") {
      router.push("/#top");
      setTimeout(fn, 420);
    } else {
      fn();
    }
  };

  const actions: ActionItem[] = useMemo(
    () => [
      {
        id: "nav-home",
        group: "Navigate",
        title: "Go to 3D Desk & Home",
        subtitle: "Interactive 3D workbench on /",
        keywords: "home desk top hero",
        icon: Home,
        run: () => {
          setOpen(false);
          router.push("/#top");
        },
      },
      {
        id: "nav-tools",
        group: "Navigate",
        title: "Open Amrita Marks OCR & Relative SGPA",
        subtitle: "Drop students.amrita.edu screenshot · Bell curve & End-Sem targets",
        keywords: "marks ocr sgpa cgpa relative calculator curve amrita tools",
        icon: Calculator,
        run: () => {
          setOpen(false);
          router.push("/tools");
        },
      },
      {
        id: "nav-timetable",
        group: "Navigate",
        title: "Open Live Section-G Timetable",
        subtitle: "Room D205 / Lab schedule + G1/G2 switcher",
        keywords: "timetable schedule class lab section g next",
        icon: Clock,
        run: () => {
          setOpen(false);
          router.push("/tools#timetable");
        },
      },
      {
        id: "nav-certs",
        group: "Navigate",
        title: "Inspect Earned Certificates",
        subtitle: "NexHack 2.0 (IITM Delhi) & MATLAB Onramp (MathWorks)",
        keywords: "certificates credentials nexhack matlab hackathon",
        icon: Award,
        run: () => {
          setOpen(false);
          router.push("/#certificates");
        },
      },
      {
        id: "nav-owner",
        group: "Navigate",
        title: "Open Owner Management Console",
        subtitle: "Locked to architrenjeev@gmail.com · Cloud marks & Live CMS",
        keywords: "owner login admin supabase cms private",
        icon: Lock,
        run: () => {
          setOpen(false);
          router.push("/owner");
        },
      },
      {
        id: "nav-resume",
        group: "Navigate",
        title: "Open Printable Résumé",
        subtitle: "Clean print-ready CV at /resume",
        keywords: "resume cv print pdf",
        icon: FileText,
        run: () => {
          setOpen(false);
          window.open("/resume", "_blank");
        },
      },

      // 3D Desk Controls
      {
        id: "desk-cycle-omen",
        group: "3D Desk Hardware",
        title: "Cycle HP Omen 16 Website",
        subtitle: "Switch between CivicEye, ArchiSpace & MetrikAI on Windows 11",
        keywords: "laptop omen windows switch website civiceye metrikai",
        icon: Laptop,
        run: () => runOnDesk(() => dispatchDeskCommand({ type: "cycle_laptop_site" })),
      },
      {
        id: "desk-flip-phone",
        group: "3D Desk Hardware",
        title: "Flip Nothing Phone ↔ Glyph Interface",
        subtitle: "Toggle between AgriPulse app screen & glowing Glyph LEDs",
        keywords: "phone nothing flip glyph agripulse",
        icon: Smartphone,
        run: () => runOnDesk(() => dispatchDeskCommand({ type: "toggle_phone_flip" })),
      },
      {
        id: "desk-earbuds",
        group: "3D Desk Hardware",
        title: "Open / Close Nothing Ear Case",
        subtitle: "Toggle transparent clamshell lid over red/white stem buds",
        keywords: "earbuds earphones nothing ear case open close",
        icon: Headphones,
        run: () => runOnDesk(() => dispatchDeskCommand({ type: "toggle_earbuds_case" })),
      },
      ...PRINT_JOBS.map((job) => ({
        id: `desk-print-${job.id}`,
        group: "3D Desk Hardware" as const,
        title: `3D Print: ${job.shortLabel}`,
        subtitle: `Load ${job.gcode} (${job.material} · ${job.nozzleTemp}°C) on the 3D printer`,
        keywords: `3d print printer stl gcode ${job.shortLabel.toLowerCase()} iron man 404 robotics`,
        icon: Cpu,
        run: () => runOnDesk(() => dispatchDeskCommand({ type: "set_print_model", model: job.id })),
      })),

      // Direct Credentials & External Links
      {
        id: "ext-nexhack",
        group: "Credentials & Links",
        title: "Open NexHack 2.0 Official Certificate PDF",
        subtitle: "NexVerse IITM · National Level Hackathon (5 Sep 2026)",
        keywords: "nexhack pdf certificate iitm delhi",
        icon: ExternalLink,
        run: () => {
          setOpen(false);
          window.open("/certificates/archit-renjeev-nexhack-2026.pdf", "_blank");
        },
      },
      {
        id: "ext-matlab",
        group: "Credentials & Links",
        title: "Open MATLAB Onramp Official Certificate PDF",
        subtitle: "MathWorks Training Services · 100% Completion (18 Nov 2026)",
        keywords: "matlab mathworks pdf certificate",
        icon: ExternalLink,
        run: () => {
          setOpen(false);
          window.open("/certificates/archit-renjeev-matlab-onramp-2026.pdf", "_blank");
        },
      },
      {
        id: "ext-civiceye",
        group: "Credentials & Links",
        title: "Launch CivicEye Live (civiceye.co.in)",
        subtitle: "404 Error Found flagship project",
        keywords: "civiceye live startup 404",
        icon: ExternalLink,
        run: () => {
          setOpen(false);
          window.open("https://civiceye.co.in", "_blank", "noopener,noreferrer");
        },
      },
      {
        id: "ext-github",
        group: "Credentials & Links",
        title: "Open GitHub Profile (github.com/Crepify)",
        subtitle: "Public repositories & recent commits",
        keywords: "github crepify code repos",
        icon: ExternalLink,
        run: () => {
          setOpen(false);
          window.open("https://github.com/Crepify", "_blank", "noopener,noreferrer");
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pathname, router],
  );

  // Instant Inline Smart Command Evaluator (e.g. "att 28/34" or "next class")
  const quickCalcHint = useMemo(() => {
    const q = query.trim().toLowerCase();
    const attMatch = q.match(/^(?:att|attendance)?\s*(\d+)\s*(?:\/|\s+)\s*(\d+)$/);
    if (attMatch) {
      const att = Number(attMatch[1]);
      const held = Number(attMatch[2]);
      const res = computeAttendanceAdvice(att, held, 75);
      if (res.pct !== null) {
        return {
          badge: "INSTANT 75% ATTENDANCE CHECK",
          text:
            res.mustAttend > 0
              ? `${att}/${held} = ${res.pct.toFixed(1)}% · Attend next ${res.mustAttend} classes in a row to reach 75%.`
              : `${att}/${held} = ${res.pct.toFixed(1)}% · Safe! You can miss ${res.canMiss} upcoming classes and stay ≥ 75%.`,
        };
      }
    }
    if (q.includes("next class") || q === "next" || q === "schedule") {
      const st = getLiveScheduleStatus("G1", new Date());
      return {
        badge: `SECTION G · ${st.istTimeLabel}`,
        text: st.currentSlot
          ? `LIVE NOW: ${st.currentSlot.courseCode} (${st.currentSlot.courseTitle}) in ${st.currentSlot.room} · ${st.minutesRemainingInCurrent}m left`
          : `UP NEXT: ${st.nextSlot.courseCode} (${st.nextSlot.courseTitle}) · ${st.nextSlot.dayName} ${st.nextSlot.start} in ${st.nextSlot.room}`,
      };
    }
    return null;
  }, [query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.keywords.includes(q),
    );
  }, [actions, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[activeIdx]?.run();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/80 px-4 pt-[11vh] backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="ArchiSpace Command Palette"
        >
          <motion.div
            initial={{ scale: 0.95, y: -12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: -8 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-3xl border border-white/15 bg-[#0b0f0d] shadow-[0_35px_100px_rgba(0,0,0,0.85)]"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search size={17} className="shrink-0 text-accent" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Jump to page, control 3D desk, or type 'att 28/34' / 'next class'…"
                className="w-full bg-transparent text-sm text-white placeholder-white/35 outline-none"
              />
              <kbd className="rounded-lg border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-white/50">
                ESC
              </kbd>
            </div>

            {quickCalcHint && (
              <div className="border-b border-accent/25 bg-accent/10 px-4 py-3">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-accent">
                  <Terminal size={12} /> {quickCalcHint.badge}
                </p>
                <p className="mt-1 text-xs font-medium text-white/95">{quickCalcHint.text}</p>
              </div>
            )}

            {/* Results List */}
            <div className="max-h-[58vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-white/45">
                  No matching commands — try <span className="font-mono text-accent">att 28/34</span>,{" "}
                  <span className="font-mono text-accent">next class</span>, or <span className="font-mono text-accent">arc reactor</span>.
                </p>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const selected = idx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={item.run}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition ${
                        selected ? "bg-accent/15 text-white" : "text-white/75 hover:bg-white/[0.05]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            selected ? "bg-accent text-black" : "bg-white/[0.06] text-accent"
                          }`}
                        >
                          <Icon size={15} />
                        </div>
                        <div>
                          <div className="text-xs font-medium">{item.title}</div>
                          <div className="text-[11px] text-white/45">{item.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="hidden rounded-full bg-white/[0.05] px-2 py-0.5 font-mono text-[9px] text-white/40 sm:inline">
                          {item.group}
                        </span>
                        {selected && <ArrowRight size={13} className="text-accent" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/10 bg-black/40 px-4 py-2 font-mono text-[10px] text-white/40">
              <span>↑↓ NAVIGATE · ↵ RUN</span>
              <span>TIP: TYPE &ldquo;ATT 28/34&rdquo; OR &ldquo;NEXT&rdquo;</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
