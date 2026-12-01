"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Clock,
  Cpu,
  FlipHorizontal2,
  Minus,
  MousePointerClick,
  Pause,
  Play,
  RefreshCw,
  Square,
  X,
} from "lucide-react";
import { SITES, type DeskElement } from "./desk/DeskScene";
import { useSiteContent } from "@/hooks/useSiteContent";
import {
  PRINT_JOBS,
  subscribeDeskCommands,
  type PrintModelId,
} from "@/lib/desk-events";
import { getLiveScheduleStatus, type LiveScheduleStatus } from "@/data/timetable";

const DeskScene = dynamic(() => import("./desk/DeskScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center font-mono text-[11px] tracking-[0.3em] text-white/40">
      BUILDING THE DESK…
    </div>
  ),
});

const NAMES: Record<DeskElement, string> = {
  laptop: "HP OMEN 16",
  phone: "NOTHING PHONE",
  earbuds: "NOTHING EAR",
  printer: "3D PRINTER",
};

type Focus = "laptop" | "phone" | null;

export default function DeskStage() {
  const { projects } = useSiteContent();
  const [siteIdx, setSiteIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [caseOpen, setCaseOpen] = useState(true);
  const [printing, setPrinting] = useState(true);
  const [printModel, setPrintModel] = useState<PrintModelId>("arc_reactor");
  const [active, setActive] = useState<DeskElement | null>(null);
  const [focus, setFocus] = useState<Focus>(null);
  const [lite, setLite] = useState(false);
  const [schedule, setSchedule] = useState<LiveScheduleStatus | null>(null);

  useEffect(() => {
    const small = window.matchMedia("(max-width: 819px)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let webgl = false;
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
    setLite(small || reduced || !webgl);
  }, []);

  // Live IST Section-G schedule ticker
  useEffect(() => {
    const tick = () => setSchedule(getLiveScheduleStatus("G1", new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  // Listen to global Ctrl+K Command Palette desk actions
  useEffect(() => {
    return subscribeDeskCommands((cmd) => {
      if (cmd.type === "set_laptop_site") {
        setActive("laptop");
        setSiteIdx(cmd.idx % SITES.length);
      } else if (cmd.type === "cycle_laptop_site") {
        setActive("laptop");
        setSiteIdx((i) => (i + 1) % SITES.length);
      } else if (cmd.type === "toggle_phone_flip") {
        setActive("phone");
        setFlipped((f) => !f);
      } else if (cmd.type === "toggle_earbuds_case") {
        setActive("earbuds");
        setCaseOpen((o) => !o);
      } else if (cmd.type === "toggle_printer_pause") {
        setActive("printer");
        setPrinting((p) => !p);
      } else if (cmd.type === "set_print_model") {
        setActive("printer");
        setPrintModel(cmd.model);
        setPrinting(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFocus(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  const site = SITES[siteIdx];
  const agripulse = projects.find((p) => p.id === "agripulse");
  const activePrintJob = PRINT_JOBS.find((j) => j.id === printModel) || PRINT_JOBS[0];

  const cycleSite = () => {
    setActive("laptop");
    setSiteIdx((i) => (i + 1) % SITES.length);
  };

  const select = (el: DeskElement) => {
    setActive(el);
    if (el === "laptop") setFocus("laptop");
    if (el === "phone") setFocus("phone");
    if (el === "earbuds") setCaseOpen((o) => !o);
    if (el === "printer") setPrinting((p) => !p);
  };

  const info = (() => {
    switch (active) {
      case "laptop":
        return `Showing ${site.title} on the Windows 11 Omen 16. Click the laptop to maximize and scroll the real site.`;
      case "phone":
        return flipped
          ? "The Nothing Phone's transparent Glyph back — click it to maximize AgriPulse."
          : "AgriPulse on the Nothing Phone. Click it to maximize, or flip it for the Glyph back.";
      case "earbuds":
        return caseOpen
          ? "Nothing Ear — transparent case open, ready to pair."
          : "Nothing Ear — clear lid closed flush over the buds. Click to open.";
      case "printer":
        return printing
          ? `Fabricating ${activePrintJob.shortLabel} (${activePrintJob.gcode}) at ${activePrintJob.nozzleTemp}°C. Switch STL models below.`
          : `Printer paused on ${activePrintJob.shortLabel}. Click to resume.`;
      default:
        return "Drag to orbit. Click the laptop or phone to maximize them — or press ⌘K / Ctrl+K.";
    }
  })();

  return (
    <div id="desk-stage" className="relative mx-auto mt-12 w-full max-w-6xl px-2">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
        className="relative h-[430px] overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(900px_420px_at_50%_0%,rgba(99,242,166,0.07),transparent_65%),linear-gradient(180deg,#070807,#050505)] sm:h-[560px]"
      >
        {lite ? (
          <div className="flex h-full items-end justify-center gap-5 px-4 pb-14 pt-10 sm:gap-10">
            <button type="button" onClick={() => setFocus("laptop")} className="w-[68%] max-w-[560px] text-left" aria-label="Maximize the laptop">
              <div className="rounded-t-2xl border border-white/10 bg-[#0a0c0b] p-2">
                <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
                  <Image src={site.img} alt={`${site.title} website on the laptop`} fill sizes="560px" className="object-cover object-top" priority />
                </div>
                <p className="py-1.5 text-center font-mono text-[9px] tracking-[0.3em] text-white/35">OMEN 16 · TAP TO MAXIMIZE</p>
              </div>
              <div className="mx-auto h-3 w-[106%] -translate-x-[3%] rounded-b-2xl border border-white/10 bg-white/[0.05]" />
            </button>
            <button type="button" onClick={() => setFocus("phone")} className="w-[19%] min-w-[88px] max-w-[150px] text-left" aria-label="Maximize the phone">
              <div className="rounded-[1.6rem] border border-white/15 bg-[#0a0c0b] p-1.5">
                <div className="relative aspect-[9/19] overflow-hidden rounded-[1.25rem]">
                  <Image src="/screens/agripulse-portrait.jpg" alt="AgriPulse app on the phone" fill sizes="150px" className="object-cover object-top" />
                </div>
                <p className="py-1.5 text-center font-mono text-[8px] tracking-[0.28em] text-white/35">NOTHING</p>
              </div>
            </button>
          </div>
        ) : (
          <DeskScene
            active={active}
            siteIdx={siteIdx}
            flipped={flipped}
            caseOpen={caseOpen}
            printing={printing}
            printModel={printModel}
            onSelect={select}
            onHover={setActive}
          />
        )}

        {/* Top-left Desk Context HUD */}
        <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-4 py-2 backdrop-blur-md">
          <MousePointerClick size={13} className="shrink-0 text-accent" />
          <p className="max-w-[430px] text-[12px] leading-snug text-white/75" aria-live="polite">
            <span className="mr-2 font-mono text-[10px] tracking-[0.2em] text-accent">
              {active ? NAMES[active] : "THE DESK"}
            </span>
            {info}
          </p>
        </div>

        {/* Top-right Live Section-G Campus Schedule HUD */}
        {schedule && (
          <Link
            href="/tools#timetable"
            className="absolute right-4 top-4 z-10 hidden items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3.5 py-2 text-xs text-white/80 backdrop-blur-md transition hover:border-accent/40 hover:text-white lg:inline-flex"
          >
            <Clock size={13} className="text-accent" />
            {schedule.currentSlot ? (
              <span>
                <span className="font-mono text-[10px] tracking-[0.16em] text-accent">LIVE CLASS · </span>
                <b className="font-medium text-white">{schedule.currentSlot.courseCode}</b> · {schedule.currentSlot.room} ({schedule.minutesRemainingInCurrent}m left)
              </span>
            ) : (
              <span>
                <span className="font-mono text-[10px] tracking-[0.16em] text-white/50">SEC-G NEXT · </span>
                <b className="font-medium text-white">{schedule.nextSlot.courseCode}</b> · {schedule.nextIsToday ? `in ${schedule.minutesUntilNext}m` : `${schedule.nextSlot.dayName.slice(0, 3)} ${schedule.nextSlot.start}`} · {schedule.nextSlot.room}
              </span>
            )}
          </Link>
        )}

        {/* ---------- Maximize: laptop = Windows 11 browser, phone = real app ---------- */}
        <AnimatePresence>
          {focus === "laptop" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
              role="dialog"
              aria-modal="true"
              aria-label={`${site.title} maximized`}
            >
              <motion.div
                initial={{ scale: 0.92, y: 16 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 8 }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
                className="flex h-full w-full max-w-[1060px] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0a0d0b] shadow-[0_50px_120px_rgba(0,0,0,0.8)]"
              >
                <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-[#0e1311] px-3 py-2">
                  <div className="flex gap-1.5" role="tablist" aria-label="Websites on this laptop">
                    {SITES.map((s, i) => (
                      <button
                        key={s.title}
                        role="tab"
                        aria-selected={i === siteIdx}
                        onClick={() => setSiteIdx(i)}
                        className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[12px] transition ${
                          i === siteIdx
                            ? "bg-accent font-medium text-black"
                            : "bg-white/[0.06] text-white/70 hover:bg-white/[0.1]"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${i === siteIdx ? "bg-black" : "bg-accent/70"}`} />
                        {s.title}
                      </button>
                    ))}
                  </div>
                  <span className="ml-1 hidden truncate rounded-full border border-white/10 bg-black/40 px-3.5 py-1 font-mono text-[11px] text-white/55 lg:block">
                    https://{site.url}
                  </span>
                  <span className="ml-auto flex items-center gap-1">
                    <a
                      href={site.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mr-2 inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-[12px] text-white/85 transition hover:bg-white/[0.12]"
                    >
                      Open real site <ArrowUpRight size={13} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setFocus(null)}
                      aria-label="Minimize window"
                      className="inline-flex h-7 w-8 items-center justify-center rounded text-white/65 transition hover:bg-white/10 hover:text-white"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="inline-flex h-7 w-8 items-center justify-center rounded text-white/40">
                      <Square size={11} />
                    </span>
                    <button
                      type="button"
                      onClick={() => setFocus(null)}
                      aria-label="Close maximized view"
                      className="inline-flex h-7 w-9 items-center justify-center rounded text-white/80 transition hover:bg-[#e81123] hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  </span>
                </div>
                <iframe
                  key={site.url}
                  src={site.href}
                  title={`${site.title} — live website`}
                  className="w-full flex-1 bg-white"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  referrerPolicy="no-referrer"
                />
                <p className="border-t border-white/10 px-4 py-2 text-center font-mono text-[10px] tracking-[0.14em] text-white/35">
                  HP OMEN 16 · WINDOWS 11 LIVE VIEWPORT · IF A SITE BLOCKS EMBEDDING, “OPEN REAL SITE” ALWAYS WORKS
                </p>
              </motion.div>
            </motion.div>
          )}

          {focus === "phone" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-30 flex items-center justify-center gap-6 bg-black/85 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label="AgriPulse maximized"
            >
              <motion.div
                initial={{ scale: 0.92, y: 16 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 8 }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
                className="h-full max-h-[520px] shrink-0 overflow-hidden rounded-[2rem] border border-white/20 bg-[#0a0c0b] shadow-[0_50px_120px_rgba(0,0,0,0.8)]"
                style={{ aspectRatio: "9/19" }}
              >
                <div className="h-full overflow-y-auto overscroll-contain">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/screens/agripulse-portrait.jpg" alt="AgriPulse app — scroll to explore" className="w-full" />
                </div>
              </motion.div>
              <div className="hidden max-w-[300px] sm:block">
                <p className="font-mono text-[10px] tracking-[0.26em] text-accent">NOTHING PHONE · MAXIMIZED</p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight">AgriPulse</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">
                  {agripulse?.description}
                </p>
                <p className="mt-3 font-mono text-[10px] leading-relaxed tracking-[0.14em] text-white/40">
                  NEXHACK · IITM DELHI — SHORTLISTED, TRAVELLED TO DELHI
                  <br />
                  SCROLL THE APP SCREEN — IT&apos;S THE REAL SCREENSHOT
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFocus(null);
                      setFlipped(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-[13px] font-medium text-black transition hover:brightness-110"
                  >
                    <FlipHorizontal2 size={14} /> See the Glyph back
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocus(null)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-[13px] text-white/85 transition hover:bg-white/[0.1]"
                  >
                    <X size={14} /> Close
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFocus(null)}
                aria-label="Close maximized view"
                className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-white/90 transition hover:bg-white/[0.16] sm:hidden"
              >
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Primary Desk Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={cycleSite}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          <RefreshCw size={14} className="text-accent" /> Next website · {SITES[(siteIdx + 1) % SITES.length].title}
        </button>
        <a
          href={site.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-[13px] font-medium text-black transition hover:brightness-110"
        >
          Open {site.title} <ArrowUpRight size={14} />
        </a>
        <button
          type="button"
          onClick={() => select("phone")}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          <FlipHorizontal2 size={14} className="text-accent" /> Maximize the phone
        </button>
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          {flipped ? "Show AgriPulse" : "Flip the Nothing Phone"}
        </button>
        <button
          type="button"
          onClick={() => select("earbuds")}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          {caseOpen ? "Close" : "Open"} Nothing Ear case
        </button>
        <button
          type="button"
          onClick={() => select("printer")}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          {printing ? <Pause size={14} className="text-accent" /> : <Play size={14} className="text-accent" />}
          {printing ? "Pause" : "Resume"} printer
        </button>
      </div>

      {/* 3D Printer STL Fabrication Switcher */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-white/45">
          <Cpu size={12} className="text-accent" /> 3D PRINT STL:
        </span>
        {PRINT_JOBS.map((job) => {
          const selected = job.id === printModel;
          return (
            <button
              key={job.id}
              type="button"
              onClick={() => {
                setActive("printer");
                setPrintModel(job.id);
                setPrinting(true);
              }}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                selected
                  ? "border-accent/55 bg-accent/15 font-medium text-accent"
                  : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white"
              }`}
            >
              {job.shortLabel}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-center font-mono text-[10px] tracking-[0.3em] text-white/35">
        {lite ? "TAP A DEVICE TO MAXIMIZE IT" : "DRAG TO ORBIT · PRESS ⌘K / CTRL+K FOR QUICK COMMANDS · SCROLL FOR THE WORK"}
      </p>
    </div>
  );
}
