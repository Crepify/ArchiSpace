"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Brain,
  Camera,
  Clock,
  CloudRain,
  Cpu,
  Ear,
  FlipHorizontal2,
  Headphones,
  LampDesk,
  Minus,
  MousePointerClick,
  Pause,
  Play,
  Radar,
  Radio,
  RefreshCw,
  Square,
  Terminal,
  Timer,
  X,
} from "lucide-react";
import { SITES, type DeskElement, type GlyphSignal } from "./desk/DeskScene";
import { useSiteContent } from "@/hooks/useSiteContent";
import { useDeskRealtime } from "@/hooks/useDeskRealtime";
import {
  CAMERA_PRESETS,
  PRINT_JOBS,
  WINDOW_WEATHERS,
  subscribeDeskCommands,
  type CameraPreset,
  type PrintModelId,
  type WindowWeather,
} from "@/lib/desk-events";
import { getLiveScheduleStatus, type LiveScheduleStatus } from "@/data/timetable";
import {
  getEarCaseAudioEnabled,
  getFocusSynthActive,
  playArchiveToggle,
  playCameraSwoosh,
  playGlyphCascade,
  playHudTick,
  playLampSwitch,
  playStepperChirp,
  playUiModal,
  setEarCaseAudioEnabled,
  setFocusSynthActive,
  subscribeEarCaseAudio,
  subscribeFocusSynth,
} from "@/lib/jarvis-sfx";
import {
  formatPomodoroClock,
  getPomodoroState,
  startPomodoro,
  subscribePomodoro,
  togglePomodoroRun,
  type PomodoroState,
} from "@/lib/pomodoro-store";
import MlTrainingLab from "./MlTrainingLab";
import NothingPhoneOS from "./NothingPhoneOS";
import { openTerminalPalette } from "./CommandPalette";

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
  monitor: "PORTRAIT TMUX DISPLAY",
  lamp: "SWING-ARM STUDY LAMP",
  phone: "NOTHING PHONE (2)",
  earbuds: "NOTHING EAR",
  printer: "3D PRINTER",
};

type Focus = "laptop" | "phone" | null;

export default function DeskStage() {
  const { projects } = useSiteContent();
  const [siteIdx, setSiteIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [caseOpen, setCaseOpen] = useState(true);
  const [focusSynth, setFocusSynth] = useState(false);
  const [lampOn, setLampOn] = useState(true);
  const [printing, setPrinting] = useState(true);
  const [printModel, setPrintModel] = useState<PrintModelId>("arc_reactor");
  const [archiveMode, setArchiveMode] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("overview");
  const [cameraTriggerSeq, setCameraTriggerSeq] = useState(0);
  const [weather, setWeather] = useState<WindowWeather>("clear");
  const [glyphSignal, setGlyphSignal] = useState<GlyphSignal>({ seq: 0 });
  const [active, setActive] = useState<DeskElement | null>(null);
  const [focus, setFocus] = useState<Focus>(null);
  const [lite, setLite] = useState(false);
  const [schedule, setSchedule] = useState<LiveScheduleStatus | null>(null);
  const [pomo, setPomo] = useState<PomodoroState>(() => ({
    running: false,
    courseCode: "23MAT116",
    durationMins: 25,
    secondsLeft: 25 * 60,
    completedLogs: [],
  }));

  const triggerLocalGlyphWave = useCallback((zone?: number) => {
    setGlyphSignal((prev) => ({ seq: prev.seq + 1, zone }));
  }, []);

  const { onlineCount, lastPingLabel, broadcastGlyphPing } = useDeskRealtime(() => {
    setFlipped(true);
    triggerLocalGlyphWave(undefined);
    playGlyphCascade();
  });

  useEffect(() => {
    setCaseOpen(getEarCaseAudioEnabled());
    setFocusSynth(getFocusSynthActive());
    setPomo(getPomodoroState());

    const unsubEar = subscribeEarCaseAudio((enabled) => setCaseOpen(enabled));
    const unsubFocus = subscribeFocusSynth((wanted) => setFocusSynth(wanted));
    const unsubPomo = subscribePomodoro((next) => {
      setPomo(next);
      // Pulse Nothing Glyph charging bar every full minute during active Pomodoro sprint
      if (next.running && next.secondsLeft > 0 && next.secondsLeft % 60 === 0) {
        triggerLocalGlyphWave(3);
      }
    });
    return () => {
      unsubEar();
      unsubFocus();
      unsubPomo();
    };
  }, [triggerLocalGlyphWave]);

  const toggleEarCaseAudio = useCallback((forcedNext?: boolean) => {
    const current = getEarCaseAudioEnabled();
    const next = forcedNext !== undefined ? forcedNext : !current;
    setEarCaseAudioEnabled(next, true);
    setCaseOpen(next);
  }, []);

  const toggleFocusDrone = useCallback(() => {
    const next = !getFocusSynthActive();
    if (next && !getEarCaseAudioEnabled()) {
      setEarCaseAudioEnabled(true, true);
      setCaseOpen(true);
    }
    setFocusSynthActive(next);
    setFocusSynth(next);
  }, []);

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

  useEffect(() => {
    const tick = () => setSchedule(getLiveScheduleStatus("G1", new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  const toggleArchive = () => {
    setArchiveMode((prev) => {
      const next = !prev;
      playArchiveToggle(next);
      return next;
    });
  };

  const selectCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTriggerSeq((s) => s + 1);
    playCameraSwoosh();
  }, []);

  useEffect(() => {
    return subscribeDeskCommands((cmd) => {
      if (cmd.type === "set_laptop_site") {
        setActive("laptop");
        setSiteIdx(cmd.idx % SITES.length);
        playHudTick();
      } else if (cmd.type === "cycle_laptop_site") {
        setActive("laptop");
        setSiteIdx((i) => (i + 1) % SITES.length);
        playHudTick();
      } else if (cmd.type === "open_ml_lab") {
        const mlIdx = SITES.findIndex((s) => s.internalLab);
        setSiteIdx(mlIdx >= 0 ? mlIdx : 3);
        setActive("laptop");
        setFocus("laptop");
        playUiModal(true);
      } else if (cmd.type === "toggle_phone_flip") {
        setActive("phone");
        setFlipped((f) => !f);
        playHudTick();
      } else if (cmd.type === "toggle_earbuds_case") {
        setActive("earbuds");
        toggleEarCaseAudio();
      } else if (cmd.type === "set_earbuds_case") {
        setActive("earbuds");
        toggleEarCaseAudio(cmd.open);
      } else if (cmd.type === "toggle_printer_pause") {
        setActive("printer");
        setPrinting((p) => !p);
        playStepperChirp();
      } else if (cmd.type === "set_print_model") {
        setActive("printer");
        setPrintModel(cmd.model);
        setPrinting(true);
        playStepperChirp();
      } else if (cmd.type === "toggle_archive_mode") {
        setArchiveMode((prev) => {
          const next = !prev;
          playArchiveToggle(next);
          return next;
        });
      } else if (cmd.type === "toggle_desk_lamp") {
        setActive("lamp");
        setLampOn((prev) => {
          const next = cmd.on !== undefined ? cmd.on : !prev;
          playLampSwitch(next);
          return next;
        });
      } else if (cmd.type === "set_camera_preset") {
        selectCameraPreset(cmd.preset);
      } else if (cmd.type === "set_window_weather") {
        setWeather(cmd.weather);
        playCameraSwoosh();
      } else if (cmd.type === "trigger_glyph_wave") {
        setFlipped(true);
        triggerLocalGlyphWave(cmd.zone);
      }
    });
  }, [selectCameraPreset, toggleEarCaseAudio, triggerLocalGlyphWave]);

  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFocus(null);
        playUiModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  const site = SITES[siteIdx];
  const agripulse = projects.find((p) => p.id === "agripulse");
  const activePrintJob = PRINT_JOBS.find((j) => j.id === printModel) || PRINT_JOBS[0];
  const pomodoroLabel = pomo.running
    ? `${formatPomodoroClock(pomo.secondsLeft)} · ${pomo.courseCode}`
    : null;

  const cycleSite = () => {
    setActive("laptop");
    setSiteIdx((i) => (i + 1) % SITES.length);
    playHudTick();
  };

  const openMlLabOnOmen = () => {
    const mlIdx = SITES.findIndex((s) => s.internalLab);
    setSiteIdx(mlIdx >= 0 ? mlIdx : 3);
    setActive("laptop");
    setFocus("laptop");
    playUiModal(true);
  };

  const handlePingGlyph = () => {
    setFlipped(true);
    selectCameraPreset("phone");
    triggerLocalGlyphWave(undefined);
    playGlyphCascade();
    void broadcastGlyphPing("BLR Desk");
  };

  const select = (el: DeskElement) => {
    setActive(el);
    if (el === "laptop") {
      setFocus("laptop");
      playUiModal(true);
    } else if (el === "monitor") {
      openTerminalPalette();
    } else if (el === "lamp") {
      setLampOn((prev) => {
        const next = !prev;
        playLampSwitch(next);
        return next;
      });
    } else if (el === "phone") {
      setFocus("phone");
      playUiModal(true);
    } else if (el === "earbuds") {
      toggleEarCaseAudio();
    } else if (el === "printer") {
      setPrinting((p) => !p);
      playStepperChirp();
    }
  };

  const info = (() => {
    if (archiveMode && !active) {
      return "A.R.C.H.I.V.E Workshop Diagnostic active — blueprint cages & live hardware bus telemetry online.";
    }
    switch (active) {
      case "laptop":
        return site.internalLab
          ? "PyTorch MIL Training Lab on the Omen 16. Click the laptop to run interactive patch attention."
          : `Showing ${site.title} on the Windows 11 Omen 16. Click the laptop to maximize.`;
      case "monitor":
        return "Vertical 9:16 tmux monitor streaming @Crepify git logs & GPU telemetry — click to launch zsh.";
      case "lamp":
        return lampOn
          ? "Articulated swing-arm lamp casting 3000K warm study beam. Click to switch off."
          : "Articulated swing-arm study lamp off. Click to ignite 3000K beam.";
      case "phone":
        return flipped
          ? "Nothing Phone (2) transparent back & 5-zone Glyph LED bus — click to launch Nothing OS 3.0."
          : "Nothing Phone (2) running AgriPulse AI & Glyph Composer. Click to open Nothing OS.";
      case "earbuds":
        return caseOpen
          ? "Nothing Ear (2024) — case open, UI SFX & Focus Synth unmuffled. Click case to seal & mute."
          : "Nothing Ear (2024) — lid sealed shut, Focus Synth muffled & UI SFX muted. Click to open.";
      case "printer":
        return printing
          ? `Fabricating ${activePrintJob.shortLabel} (${activePrintJob.gcode}) at ${activePrintJob.nozzleTemp}°C.`
          : `Printer paused on ${activePrintJob.shortLabel}. Click to resume.`;
      default:
        return "Orbit the 6-station desk, toggle the swing-arm study lamp, or close Nothing Ear to mute audio.";
    }
  })();

  return (
    <div id="desk-stage" className="relative mx-auto mt-12 w-full max-w-6xl px-2">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
        className={`relative h-[445px] overflow-hidden rounded-[2rem] border transition-colors duration-500 sm:h-[580px] ${
          archiveMode
            ? "border-sky2/45 bg-[radial-gradient(900px_420px_at_50%_0%,rgba(56,189,248,0.14),transparent_68%),linear-gradient(180deg,#050d14,#040608)] shadow-[0_0_70px_rgba(56,189,248,0.12)]"
            : weather === "dusk"
              ? "border-amber-300/20 bg-[radial-gradient(900px_420px_at_50%_0%,rgba(251,146,60,0.11),transparent_65%),linear-gradient(180deg,#0c0809,#050505)]"
              : "border-white/10 bg-[radial-gradient(900px_420px_at_50%_0%,rgba(99,242,166,0.07),transparent_65%),linear-gradient(180deg,#070807,#050505)]"
        }`}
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
                <p className="py-1.5 text-center font-mono text-[8px] tracking-[0.28em] text-white/35">NOTHING OS</p>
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
            archiveMode={archiveMode}
            lampOn={lampOn}
            pomodoroLabel={pomodoroLabel}
            cameraPreset={cameraPreset}
            cameraTriggerSeq={cameraTriggerSeq}
            weather={weather}
            glyphSignal={glyphSignal}
            onSelect={select}
            onHover={setActive}
          />
        )}

        {/* Top-left Desk Context HUD */}
        <div
          className={`pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border px-4 py-2 backdrop-blur-md ${
            archiveMode ? "border-sky2/40 bg-[#04131d]/75" : "border-white/10 bg-black/60"
          }`}
        >
          <MousePointerClick size={13} className={`shrink-0 ${archiveMode ? "text-sky2" : "text-accent"}`} />
          <p className="max-w-[380px] text-[12px] leading-snug text-white/80" aria-live="polite">
            <span className={`mr-2 font-mono text-[10px] tracking-[0.2em] ${archiveMode ? "text-sky2" : "text-accent"}`}>
              {active ? NAMES[active] : archiveMode ? "A.R.C.H.I.V.E" : "THE DESK"}
            </span>
            {info}
          </p>
        </div>

        {/* Top-right Hardware Sync Bar: Pomodoro + Presence + Focus Synth + A.R.C.H.I.V.E + Nothing Ear */}
        <div className="absolute right-4 top-4 z-10 flex flex-wrap items-center justify-end gap-1.5">
          {schedule && !pomo.running && (
            <Link
              href="/tools#timetable"
              className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-white/80 backdrop-blur-md transition hover:border-accent/40 hover:text-white xl:inline-flex"
            >
              <Clock size={12} className="text-accent" />
              {schedule.currentSlot ? (
                <span>
                  <span className="font-mono text-[10px] text-accent">LIVE · </span>
                  <b className="font-medium text-white">{schedule.currentSlot.courseCode}</b>
                </span>
              ) : (
                <span>
                  <span className="font-mono text-[10px] text-white/50">NEXT · </span>
                  <b className="font-medium text-white">{schedule.nextSlot.courseCode}</b>
                </span>
              )}
            </Link>
          )}

          {/* Hardware-Synced Pomodoro Study Sprint Toggle */}
          <button
            type="button"
            onClick={() => {
              if (!pomo.running) {
                setLampOn(true);
                startPomodoro(pomo.durationMins, pomo.courseCode);
              } else {
                togglePomodoroRun();
              }
            }}
            title="Start/Pause hardware-synced 25m Pomodoro sprint (syncs 3D study lamp, portrait monitor & Glyph)"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.13em] backdrop-blur-md transition ${
              pomo.running
                ? "border-amber-400/55 bg-amber-400/20 font-bold text-amber-200"
                : "border-white/12 bg-black/60 text-white/75 hover:border-amber-300/45 hover:text-amber-200"
            }`}
          >
            <Timer size={12} className="text-amber-300" />
            <span>{pomo.running ? `${formatPomodoroClock(pomo.secondsLeft)} · ${pomo.courseCode}` : "25M SPRINT"}</span>
          </button>

          {/* Generative Lo-Fi / Rain Focus Synth (muffles when Nothing Ear case shuts!) */}
          <button
            type="button"
            data-sfx="custom"
            onClick={toggleFocusDrone}
            title={
              focusSynth
                ? caseOpen
                  ? "Ambient Focus Synth PLAYING — close Nothing Ear case to muffle, or click to stop"
                  : "Focus Synth MUFFLED inside closed Nothing Ear case"
                : "Start generative Lo-Fi & Bengaluru rain focus drone through Nothing Ear"
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.13em] backdrop-blur-md transition ${
              focusSynth && caseOpen
                ? "border-accent/55 bg-accent/20 font-bold text-accent"
                : focusSynth
                  ? "border-amber-400/40 bg-amber-500/10 text-amber-200"
                  : "border-white/12 bg-black/60 text-white/75 hover:border-accent/40 hover:text-accent"
            }`}
          >
            <Headphones size={12} />
            <span>{focusSynth ? (caseOpen ? "SYNTH LIVE" : "MUFFLED") : "FOCUS SYNTH"}</span>
          </button>

          {/* Supabase Realtime Desk Presence + Ping Glyph */}
          <button
            type="button"
            data-sfx="custom"
            onClick={handlePingGlyph}
            title={lastPingLabel || "Trigger 3D Nothing Glyph wave & broadcast to live visitors"}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/60 px-3 py-1.5 font-mono text-[10px] tracking-[0.13em] text-white/80 backdrop-blur-md transition hover:border-accent/45 hover:text-accent"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            <span>{onlineCount}</span>
            <Radio size={11} className="text-accent" />
            <span className="hidden sm:inline">GLYPH</span>
          </button>

          <button
            type="button"
            data-sfx="custom"
            onClick={toggleArchive}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.15em] backdrop-blur-md transition ${
              archiveMode
                ? "border-sky2 bg-sky2/20 font-bold text-sky2 shadow-[0_0_20px_rgba(56,189,248,0.35)]"
                : "border-white/12 bg-black/60 text-white/75 hover:border-sky2/45 hover:text-sky2"
            }`}
          >
            <Radar size={12} className={archiveMode ? "animate-spin" : ""} />
            A.R.C.H.I.V.E
          </button>

          {/* Nothing Ear Case = Site-Wide Minimalistic SFX & Focus Synth Gate */}
          <button
            type="button"
            data-sfx="custom"
            onClick={() => {
              selectCameraPreset("earbuds");
              toggleEarCaseAudio();
            }}
            title={
              caseOpen
                ? "Nothing Ear case OPEN (Audio ON) — click to close case & muffle/mute"
                : "Nothing Ear case SEALED (Audio MUTED) — click to open case & unmute"
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.13em] backdrop-blur-md transition ${
              caseOpen
                ? "border-accent/40 bg-accent/15 text-accent"
                : "border-red-400/35 bg-red-500/10 text-red-300"
            }`}
          >
            <Ear size={12} />
            {caseOpen ? "EAR OPEN" : "EAR SHUT"}
          </button>
        </div>

        {/* Bottom Floating Camera Bookmarks + Bengaluru Window Weather Bar */}
        {!lite && !focus && (
          <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-black/65 p-1 backdrop-blur-md">
              <span className="inline-flex items-center gap-1 pl-2.5 pr-1 font-mono text-[9.5px] tracking-[0.16em] text-white/45">
                <Camera size={11} className="text-accent" /> CAM
              </span>
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-sfx="custom"
                  onClick={() => selectCameraPreset(p.id)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition ${
                    cameraPreset === p.id
                      ? "bg-accent font-semibold text-black"
                      : "text-white/65 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-black/65 p-1 backdrop-blur-md">
              <span className="inline-flex items-center gap-1 pl-2.5 pr-1 font-mono text-[9.5px] tracking-[0.16em] text-white/45">
                <CloudRain size={11} className="text-sky2" /> WINDOW
              </span>
              {WINDOW_WEATHERS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  data-sfx="custom"
                  onClick={() => {
                    setWeather(w.id);
                    playCameraSwoosh();
                  }}
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition ${
                    weather === w.id
                      ? "bg-sky2 font-semibold text-black"
                      : "text-white/65 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ---------- Maximize: laptop = Windows 11 browser / ML Lab, phone = Nothing OS 3.0 ---------- */}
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
                  <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Tabs on this laptop">
                    {SITES.map((s, i) => (
                      <button
                        key={s.title}
                        role="tab"
                        aria-selected={i === siteIdx}
                        onClick={() => setSiteIdx(i)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] transition ${
                          i === siteIdx
                            ? "bg-accent font-medium text-black"
                            : "bg-white/[0.06] text-white/70 hover:bg-white/[0.1]"
                        }`}
                      >
                        {s.internalLab ? (
                          <Brain size={12} className={i === siteIdx ? "text-black" : "text-accent"} />
                        ) : (
                          <span className={`h-1.5 w-1.5 rounded-full ${i === siteIdx ? "bg-black" : "bg-accent/70"}`} />
                        )}
                        {s.title}
                      </button>
                    ))}
                  </div>
                  <span className="ml-1 hidden truncate rounded-full border border-white/10 bg-black/40 px-3.5 py-1 font-mono text-[11px] text-white/55 xl:block">
                    https://{site.url}
                  </span>
                  <span className="ml-auto flex items-center gap-1">
                    <a
                      href={site.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mr-2 inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-[12px] text-white/85 transition hover:bg-white/[0.12]"
                    >
                      {site.internalLab ? "Open GitHub repo" : "Open real site"} <ArrowUpRight size={13} />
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

                {site.internalLab ? (
                  <div className="w-full flex-1 overflow-hidden">
                    <MlTrainingLab />
                  </div>
                ) : (
                  <iframe
                    key={site.url}
                    src={site.href}
                    title={`${site.title} — live website`}
                    className="w-full flex-1 bg-white"
                    sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                    referrerPolicy="no-referrer"
                  />
                )}

                <p className="border-t border-white/10 px-4 py-2 text-center font-mono text-[10px] tracking-[0.14em] text-white/35">
                  {site.internalLab
                    ? "HP OMEN 16 · PYTORCH 2.0 MIL LAB · REAL 3-SEED PANDA TELEMETRY & INTERACTIVE PATCH ATTENTION"
                    : "HP OMEN 16 · WINDOWS 11 LIVE VIEWPORT · IF A SITE BLOCKS EMBEDDING, “OPEN REAL SITE” ALWAYS WORKS"}
                </p>
              </motion.div>
            </motion.div>
          )}

          {focus === "phone" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-30 flex items-center justify-center gap-7 bg-black/85 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label="Nothing Phone OS maximized"
            >
              <motion.div
                initial={{ scale: 0.92, y: 16 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 8 }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
                className="h-full max-h-[525px] w-[268px] shrink-0 overflow-hidden rounded-[2.4rem] border-[3px] border-white/25 bg-[#080a09] shadow-[0_50px_120px_rgba(0,0,0,0.85)]"
              >
                <NothingPhoneOS
                  onTriggerGlyph={(zone) => triggerLocalGlyphWave(zone)}
                  onBroadcastGlyph={() => {
                    triggerLocalGlyphWave(undefined);
                    void broadcastGlyphPing("Nothing OS");
                  }}
                />
              </motion.div>

              <div className="hidden max-w-[320px] sm:block">
                <p className="font-mono text-[10px] tracking-[0.26em] text-accent">
                  NOTHING PHONE (2) · INTERACTIVE OS
                </p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight">AgriPulse AI &amp; Glyph Bus</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">
                  {agripulse?.description}
                </p>
                <p className="mt-3 font-mono text-[10px] leading-relaxed tracking-[0.14em] text-white/45">
                  • TEST KNAPSACK BOTTLE-CAP MATH &amp; APMC MANDI RATES
                  <br />
                  • PLAY THE 8-PAD GLYPH COMPOSER TO FLASH THE 3D LEDS
                  <br />• CHECK LIVE SECTION-G CLASSES OR VIEW NEXHACK SCREENSHOT
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFocus(null);
                      setFlipped(true);
                      selectCameraPreset("phone");
                      triggerLocalGlyphWave(undefined);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-[13px] font-medium text-black transition hover:brightness-110"
                  >
                    <FlipHorizontal2 size={14} /> Inspect 3D Glyph Back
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
          onClick={openMlLabOnOmen}
          className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-4 py-2.5 text-[13px] font-medium text-accent backdrop-blur-md transition hover:bg-accent/25"
        >
          <Brain size={14} /> Open PyTorch ML Lab
        </button>
        <button
          type="button"
          onClick={() => openTerminalPalette()}
          className="inline-flex items-center gap-2 rounded-full border border-sky2/35 bg-sky2/10 px-4 py-2.5 font-mono text-[12px] text-sky2 backdrop-blur-md transition hover:bg-sky2/20"
        >
          <Terminal size={14} /> archit@omen16:~$
        </button>
        <button
          type="button"
          data-sfx="custom"
          onClick={cycleSite}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          <RefreshCw size={14} className="text-accent" /> Next tab · {SITES[(siteIdx + 1) % SITES.length].title}
        </button>
        <button
          type="button"
          data-sfx="custom"
          onClick={() => select("lamp")}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[13px] backdrop-blur-md transition ${
            lampOn
              ? "border-amber-300/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20"
              : "border-white/12 bg-white/[0.04] text-white/75 hover:bg-white/[0.09]"
          }`}
        >
          <LampDesk size={14} className="text-amber-300" /> {lampOn ? "Lamp On (3000K)" : "Lamp Off"}
        </button>
        <button
          type="button"
          onClick={() => {
            setFlipped((f) => !f);
            selectCameraPreset("phone");
          }}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          {flipped ? "Show Nothing OS Front" : "Flip Nothing Phone"}
        </button>
        <button
          type="button"
          data-sfx="custom"
          onClick={() => select("earbuds")}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.09]"
        >
          {caseOpen ? "Close Nothing Ear (Mute)" : "Open Nothing Ear (Unmute)"}
        </button>
        <button
          type="button"
          data-sfx="custom"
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
              data-sfx="custom"
              onClick={() => {
                setActive("printer");
                setPrintModel(job.id);
                setPrinting(true);
                playStepperChirp();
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
        {lite
          ? "TAP A DEVICE TO MAXIMIZE IT"
          : "CLOSE NOTHING EAR TO MUFFLE SYNTH & MUTE UI SFX · PRESS ⌘K / CTRL+K FOR ZSH TERMINAL"}
      </p>
    </div>
  );
}
