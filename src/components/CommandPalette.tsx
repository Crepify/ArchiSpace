"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CAMERA_PRESETS,
  PRINT_JOBS,
  dispatchDeskCommand,
  type CameraPreset,
  type WindowWeather,
} from "@/lib/desk-events";
import { computeAttendanceAdvice } from "@/lib/amrita-grading";
import { getLiveScheduleStatus, SECTION_G_SLOTS } from "@/data/timetable";
import { triggerArchitectureInspector } from "./ArchitectureInspectorModal";
import {
  getEarCaseAudioEnabled,
  getFocusSynthActive,
  playTerminalKey,
  playUiModal,
  setEarCaseAudioEnabled,
  setFocusSynthActive,
} from "@/lib/jarvis-sfx";
import { ARCHIVE_MAN_PAGES, answerArchiveQuery } from "@/lib/archive-kb";
import {
  formatPomodoroClock,
  getPomodoroState,
  resetPomodoro,
  startPomodoro,
  togglePomodoroRun,
} from "@/lib/pomodoro-store";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { GUESTBOOK_REFRESH_EVENT } from "./BuilderGuestbook";

export const OPEN_TERMINAL_EVENT = "archispace:open-terminal";

export function openTerminalPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_TERMINAL_EVENT));
  }
}

export const triggerCommandPalette = openTerminalPalette;

type TermEntry = {
  id: number;
  cmd?: string;
  lines: { text: string; tone?: "default" | "accent" | "sky" | "amber" | "dim" | "err" }[];
};

type FzfScript = {
  cmd: string;
  flag: string;
  desc: string;
  keywords: string;
  exec: () => void;
};

const PING_TARGETS: Record<string, string> = {
  civiceye: "https://civiceye.co.in",
  archispace: "https://architspace.vercel.app",
  metrik: "https://metrik-1z5z.onrender.com/health",
  github: "https://api.github.com/users/Crepify",
};

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [fzfIdx, setFzfIdx] = useState(0);
  const [cmdHistory, setCmdHistory] = useState<string[]>([
    "neofetch",
    "nvidia-smi",
    "ping civiceye",
    "schedule",
  ]);
  const [histCursor, setHistCursor] = useState<number>(-1);
  const [buffer, setBuffer] = useState<TermEntry[]>([
    {
      id: 1,
      lines: [
        {
          text: "ArchiSpace Linux 6.8.0-omen16-blr (tty1) · zsh 5.9 + fzf",
          tone: "accent",
        },
        {
          text: "Built-ins: ask <question> · man <civiceye|abmil|metrik|agripulse|shopongo|rls> · sign \"msg\" --from @you · pomo · focus · lamp · neofetch · nvidia-smi · ping <target> · clear",
          tone: "dim",
        },
      ],
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(2);

  const appendOutput = useCallback(
    (
      cmd: string | undefined,
      lines: { text: string; tone?: "default" | "accent" | "sky" | "amber" | "dim" | "err" }[],
    ) => {
      const id = seqRef.current++;
      setBuffer((prev) => [...prev.slice(-18), { id, cmd, lines }]);
    },
    [],
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [buffer, open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          playUiModal(!prev);
          return !prev;
        });
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        playUiModal(false);
        setOpen(false);
      }
    };
    const onCustomOpen = () => {
      playUiModal(true);
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_TERMINAL_EVENT, onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_TERMINAL_EVENT, onCustomOpen);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setInput("");
      setFzfIdx(0);
      setHistCursor(-1);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const runOnDesk = useCallback(
    (fn: () => void) => {
      setOpen(false);
      if (pathname !== "/") {
        router.push("/#desk-stage");
        setTimeout(fn, 420);
      } else {
        document.getElementById("desk-stage")?.scrollIntoView({ behavior: "smooth", block: "center" });
        fn();
      }
    },
    [pathname, router],
  );

  const fzfScripts: FzfScript[] = useMemo(
    () => [
      {
        cmd: "./open-ml-lab.sh",
        flag: "--gpu omen16",
        desc: "Launch PyTorch ABMIL & Whole-Slide Attention Lab on Omen 16",
        keywords: "ml ai pytorch training lab prostate mil clam abmil omen",
        exec: () => runOnDesk(() => dispatchDeskCommand({ type: "open_ml_lab" })),
      },
      {
        cmd: "./archive-diag.sh",
        flag: "--toggle",
        desc: "Toggle A.R.C.H.I.V.E Arc-Blue blueprint cages & radar HUD",
        keywords: "archive diagnostic radar wireframe hud blueprint telemetry",
        exec: () => runOnDesk(() => dispatchDeskCommand({ type: "toggle_archive_mode" })),
      },
      {
        cmd: "./ping-glyph.sh",
        flag: "--5-zone-led",
        desc: "Flip Nothing Phone (2), zoom macro & fire 5-zone Glyph wave",
        keywords: "nothing phone glyph led sequencers pulse flip",
        exec: () =>
          runOnDesk(() => {
            dispatchDeskCommand({ type: "set_camera_preset", preset: "phone" });
            dispatchDeskCommand({ type: "trigger_glyph_wave" });
          }),
      },
      {
        cmd: "./focus-synth.sh",
        flag: "--lofi-rain",
        desc: "Toggle Generative Lo-Fi & Rain Focus Synth (muffled when Nothing Ear shuts)",
        keywords: "focus synth lofi rain ambient drone audio nothing ear",
        exec: () => {
          const next = !getFocusSynthActive();
          if (next && !getEarCaseAudioEnabled()) {
            setEarCaseAudioEnabled(true, true);
            dispatchDeskCommand({ type: "set_earbuds_case", open: true });
          }
          setFocusSynthActive(next);
          setOpen(false);
        },
      },
      {
        cmd: "./study-lamp.sh",
        flag: "--3000k-beam",
        desc: "Toggle 3D Articulated Swing-Arm Architect Study Lamp on the desk",
        keywords: "lamp light study beam 3000k desk",
        exec: () => runOnDesk(() => dispatchDeskCommand({ type: "toggle_desk_lamp" })),
      },
      {
        cmd: "cd /#systems",
        flag: "--shopongo-rls",
        desc: "Open ShopOnGo Sensor Fusion & Interactive Supabase RLS Simulator",
        keywords: "shopongo sensor fusion rls sql postgres security simulator systems",
        exec: () => {
          setOpen(false);
          router.push("/#systems");
        },
      },
      {
        cmd: "cd /#guestbook",
        flag: "--sign-wall",
        desc: "Jump to Cryptographic Builder Telemetry Guestbook",
        keywords: "guestbook sign telemetry wallbuilders",
        exec: () => {
          setOpen(false);
          router.push("/#guestbook");
        },
      },
      {
        cmd: "./nothing-ear-sfx.sh",
        flag: getEarCaseAudioEnabled() ? "--close-mute" : "--open-unmute",
        desc: getEarCaseAudioEnabled()
          ? "Close 3D Nothing Ear case & mute global UI sound effects"
          : "Open 3D Nothing Ear case & enable minimalistic UI sound effects",
        keywords: "nothing ear earbuds sound sfx audio mute unmute case",
        exec: () =>
          runOnDesk(() => {
            dispatchDeskCommand({ type: "set_camera_preset", preset: "earbuds" });
            dispatchDeskCommand({ type: "toggle_earbuds_case" });
          }),
      },
      {
        cmd: "./weather-monsoon.sh",
        flag: "--blr-rain",
        desc: "Switch 4-pane desk window to Bengaluru Monsoon Rain on glass",
        keywords: "window weather monsoon rain bengaluru glass storm",
        exec: () => runOnDesk(() => dispatchDeskCommand({ type: "set_window_weather", weather: "monsoon" })),
      },
      {
        cmd: "./weather-dusk.sh",
        flag: "--golden-hour",
        desc: "Switch 4-pane desk window to Warm Bengaluru Dusk",
        keywords: "window weather dusk sunset warm golden",
        exec: () => runOnDesk(() => dispatchDeskCommand({ type: "set_window_weather", weather: "dusk" })),
      },
      ...CAMERA_PRESETS.map((cp) => ({
        cmd: `./cam-${cp.id}.sh`,
        flag: `--focus ${cp.id}`,
        desc: `Fly 3D Desk camera bookmark -> ${cp.label}`,
        keywords: `camera zoom focus preset ${cp.id} ${cp.label.toLowerCase()}`,
        exec: () => runOnDesk(() => dispatchDeskCommand({ type: "set_camera_preset", preset: cp.id })),
      })),
      ...PRINT_JOBS.map((job) => ({
        cmd: `./fab-${job.id}.sh`,
        flag: `--stl ${job.material}`,
        desc: `Load ${job.label} (${job.gcode}) on 3D Printer`,
        keywords: `3d print printer stl gcode ${job.label.toLowerCase()}`,
        exec: () => runOnDesk(() => dispatchDeskCommand({ type: "set_print_model", model: job.id })),
      })),
      {
        cmd: "cd /resume",
        flag: "--pdf-ready",
        desc: "Open live Supabase-synced Engineering Resume + 1-page PDF export",
        keywords: "resume cv pdf print download recruiter ats",
        exec: () => {
          setOpen(false);
          router.push("/resume");
        },
      },
      {
        cmd: "cd /#civiclens",
        flag: "--onnx-int8",
        desc: "Jump to CivicLENS YOLOv8 INT8 Computer-Vision Triage Sandbox",
        keywords: "civiclens cv yolo onnx pothole garbage computer vision sandbox",
        exec: () => {
          setOpen(false);
          router.push("/#civiclens");
        },
      },
      {
        cmd: "cd /#logs",
        flag: "--field-notes",
        desc: "Read Engineering Build Logs (ONNX INT8, Gated MIL, Cold Starts)",
        keywords: "logs blog notes writeups engineering field notes",
        exec: () => {
          setOpen(false);
          router.push("/#logs");
        },
      },
      {
        cmd: "cd /#crew",
        flag: "--404-error-found",
        desc: "Jump to 404 Error Found Co-Builder Lab & Pitch Form",
        keywords: "404 error found crew team startup collaborate pitch",
        exec: () => {
          setOpen(false);
          router.push("/#crew");
        },
      },
      {
        cmd: "cd /tools",
        flag: "--ocr-sgpa",
        desc: "Open Amrita Marks OCR, Gaussian SGPA & Section-G Timetable",
        keywords: "tools ocr marks sgpa cgpa attendance amrita timetable",
        exec: () => {
          setOpen(false);
          router.push("/tools");
        },
      },
      {
        cmd: "./inspect-api.sh",
        flag: "--target civiceye",
        desc: "Inspect CivicEye 4-stage architecture, RLS rules & live RTT ping",
        keywords: "architecture backend api ping civiceye under the hood",
        exec: () => {
          setOpen(false);
          triggerArchitectureInspector("civiceye");
        },
      },
      {
        cmd: "sudo su owner",
        flag: "--auth",
        desc: "Open Sole-Owner Console (/owner) — CMS, Notes & Collab Inbox",
        keywords: "owner login admin cms certificates inbox",
        exec: () => {
          setOpen(false);
          router.push("/owner");
        },
      },
    ],
    [router, runOnDesk],
  );

  const filteredFzf = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return fzfScripts.slice(0, 7);
    return fzfScripts.filter((s) =>
      `${s.cmd} ${s.flag} ${s.desc} ${s.keywords}`.toLowerCase().includes(q),
    );
  }, [fzfScripts, input]);

  useEffect(() => {
    setFzfIdx(0);
  }, [input]);

  const executeRawShell = useCallback(
    async (raw: string): Promise<boolean> => {
      const trimmed = raw.trim();
      if (!trimmed) return false;
      const parts = trimmed.split(/\s+/);
      const bin = parts[0].toLowerCase();
      const arg = parts[1]?.toLowerCase();

      // Quick math / attendance solver e.g. `calc 18/25` or `18/25`
      const ratioMatch = trimmed.match(/^(?:calc\s+)?(\d{1,3})\s*\/\s*(\d{1,3})$/);
      if (ratioMatch) {
        const att = Number(ratioMatch[1]);
        const held = Number(ratioMatch[2]);
        if (held > 0 && att <= held) {
          const adv = computeAttendanceAdvice(att, held, 75);
          const pctVal = adv.pct ?? 0;
          const safe = pctVal >= 75;
          appendOutput(trimmed, [
            {
              text: `[attendance] ${att}/${held} = ${pctVal.toFixed(1)}% (Amrita threshold: 75.0%)`,
              tone: safe ? "accent" : "err",
            },
            {
              text: safe
                ? `✓ Safe buffer: can miss ${adv.canMiss} upcoming class(es) and stay >= 75%.`
                : `⚠ Deficit: attend next ${adv.mustAttend} consecutive class(es) to recover 75%.`,
              tone: "default",
            },
          ]);
          return true;
        }
      }

      if (bin === "clear" || bin === "cls") {
        setBuffer([]);
        return true;
      }

      if (bin === "exit" || bin === "quit" || bin === ":q") {
        setOpen(false);
        return true;
      }

      if (bin === "help") {
        appendOutput(trimmed, [
          { text: "GNU zsh, version 5.9 (x86_64-pc-linux-gnu) — ArchiSpace + A.R.C.H.I.V.E Shell", tone: "accent" },
          { text: "  ask <question>          Query A.R.C.H.I.V.E technical KB (e.g. 'ask how does civiceye quantize yolo?')", tone: "accent" },
          { text: "  man <topic>             Unix manual page: civiceye | abmil | metrik | agripulse | shopongo | rls", tone: "sky" },
          { text: "  sign \"msg\" --from @you  Commit signed 1-line note to public Builder Guestbook", tone: "default" },
          { text: "  pomo [start|stop|reset] Hardware-synced 25m/50m Pomodoro study sprint", tone: "default" },
          { text: "  focus | lamp            Toggle Nothing Ear Lo-Fi Rain Synth or 3D Study Lamp", tone: "default" },
          { text: "  neofetch | nvidia-smi | ls | ping <target> | schedule | git log | clear", tone: "default" },
          { text: "  archive | glyph | mute | unmute | 34/42 (attendance math)", tone: "sky" },
        ]);
        return true;
      }

      if (bin === "man") {
        const topic = arg || "";
        const page = ARCHIVE_MAN_PAGES[topic];
        if (!page) {
          appendOutput(trimmed, [
            {
              text: `What manual page do you want? Available: man civiceye | man abmil | man metrik | man agripulse | man shopongo | man rls`,
              tone: "amber",
            },
          ]);
          return true;
        }
        appendOutput(trimmed, [
          { text: `${page.topic.padEnd(42)} ArchiSpace Engineering Manual`, tone: "accent" },
          { text: `NAME\n    ${page.name}`, tone: "sky" },
          { text: `SYNOPSIS\n    ${page.synopsis}`, tone: "default" },
          { text: `ARCHITECTURE\n    ${page.architecture}`, tone: "default" },
          ...page.invariants.map((ln) => ({ text: `  • ${ln}`, tone: "default" as const })),
          { text: `REPO: ${page.repo}`, tone: "dim" },
        ]);
        return true;
      }

      if (bin === "ask" || bin === "ai") {
        const q = parts.slice(1).join(" ");
        const lines = answerArchiveQuery(q);
        appendOutput(
          trimmed,
          lines.map((text, idx) => ({
            text,
            tone: idx === 0 ? ("accent" as const) : ("default" as const),
          })),
        );
        return true;
      }

      if (bin === "sign") {
        const fromMatch = trimmed.match(/--from\s+([^\s"]+)/i);
        const handleVal = fromMatch ? fromMatch[1] : "@cli_builder";
        const msgRaw = trimmed
          .replace(/^sign\s+/i, "")
          .replace(/--from\s+[^\s"]+/i, "")
          .trim()
          .replace(/^["']|["']$/g, "");
        if (msgRaw.length < 3) {
          appendOutput(trimmed, [
            { text: 'Usage: sign "your 1-line builder note" --from @yourhandle', tone: "amber" },
          ]);
          return true;
        }
        appendOutput(trimmed, [{ text: `Signing archispace_guestbook as ${handleVal}...`, tone: "sky" }]);
        try {
          const supabase = getSupabaseBrowserClient();
          const { error } = await supabase.rpc("sign_archispace_guestbook", {
            p_handle: handleVal.startsWith("@") ? handleVal : `@${handleVal}`,
            p_message: msgRaw,
            p_badge: "zsh CLI",
          });
          if (error) throw error;
          window.dispatchEvent(new CustomEvent(GUESTBOOK_REFRESH_EVENT));
          appendOutput(undefined, [
            { text: `✓ Committed to public.archispace_guestbook! Run 'cd /#guestbook' to view.`, tone: "accent" },
          ]);
        } catch (err) {
          appendOutput(undefined, [
            { text: `sign error: ${err instanceof Error ? err.message : "failed"}`, tone: "err" },
          ]);
        }
        return true;
      }

      if (bin === "focus" || bin === "synth" || bin === "lofi") {
        const next = arg === "off" ? false : arg === "on" ? true : !getFocusSynthActive();
        if (next && !getEarCaseAudioEnabled()) {
          setEarCaseAudioEnabled(true, true);
          dispatchDeskCommand({ type: "set_earbuds_case", open: true });
        }
        setFocusSynthActive(next);
        appendOutput(trimmed, [
          {
            text: next
              ? "[focus-synth] Generative Lo-Fi + Bengaluru Rain synth PLAYING (close Nothing Ear case to muffle)."
              : "[focus-synth] Ambient Focus Synth STOPPED.",
            tone: next ? "accent" : "amber",
          },
        ]);
        return true;
      }

      if (bin === "lamp" || bin === "light") {
        const forced = arg === "on" ? true : arg === "off" ? false : undefined;
        dispatchDeskCommand({ type: "toggle_desk_lamp", on: forced });
        appendOutput(trimmed, [
          { text: "[desk-lamp] Toggled 3000K articulated swing-arm study lamp.", tone: "accent" },
        ]);
        return true;
      }

      if (bin === "pomo" || bin === "pomodoro") {
        if (arg === "stop" || arg === "pause") {
          togglePomodoroRun();
          const st = getPomodoroState();
          appendOutput(trimmed, [
            { text: `[pomodoro] ${st.running ? "Resumed" : "Paused"} at ${formatPomodoroClock(st.secondsLeft)} (${st.courseCode}).`, tone: "amber" },
          ]);
          return true;
        }
        if (arg === "reset") {
          resetPomodoro(25);
          appendOutput(trimmed, [{ text: "[pomodoro] Reset to 25:00.", tone: "sky" }]);
          return true;
        }
        const mins = Number(parts[1]) === 50 ? 50 : Number(parts[1]) === 5 ? 5 : 25;
        const course = parts[2] ? parts[2].toUpperCase() : getPomodoroState().courseCode;
        dispatchDeskCommand({ type: "toggle_desk_lamp", on: true });
        startPomodoro(mins, course);
        appendOutput(trimmed, [
          {
            text: `[pomodoro] Started ${mins}m sprint for ${course} — synced to 3D Portrait Monitor, Study Lamp & Nothing Glyph!`,
            tone: "accent",
          },
        ]);
        return true;
      }

      if (bin === "whoami") {
        appendOutput(trimmed, [
          {
            text: "archit_renjeev — Backend-focused Developer & B.Tech AI & Data Science (Amrita Vishwa Vidyapeetham, Bengaluru)",
            tone: "accent",
          },
          { text: "Co-founder @ 404 Error Found · GitHub: @Crepify · Location: Bengaluru, IN", tone: "dim" },
        ]);
        return true;
      }

      if (bin === "neofetch" || bin === "fastfetch") {
        const sfxOn = getEarCaseAudioEnabled();
        appendOutput(trimmed, [
          { text: "       /\\         archit@omen16-blr", tone: "accent" },
          { text: "      /  \\        -----------------", tone: "accent" },
          { text: "     / /\\ \\       OS: ArchiSpace Next 14.2 + Three.js r167", tone: "default" },
          { text: "    / ____ \\      Host: HP Omen 16 (Windows 11 + WSL2 Ubuntu)", tone: "default" },
          { text: "   /_/    \\_\\     Major: B.Tech AI & Data Science @ Amrita BLR", tone: "default" },
          { text: "                  Team: 404 Error Found (NexHack IITM Delhi · SIH26)", tone: "sky" },
          { text: "                  DB: Supabase Postgres + RLS + Realtime (ap-south-1)", tone: "default" },
          {
            text: `                  Audio Gate: Nothing Ear (2024) [${sfxOn ? "CASE OPEN · SFX ON" : "CASE SHUT · MUTED"}]`,
            tone: sfxOn ? "accent" : "amber",
          },
        ]);
        return true;
      }

      if (bin === "nvidia-smi" || bin === "nvtop") {
        appendOutput(trimmed, [
          { text: "+-----------------------------------------------------------------------------+", tone: "dim" },
          { text: "| NVIDIA-SMI 550.90   Driver: 550.90.07   CUDA Version: 12.4   PyTorch: 2.2   |", tone: "sky" },
          { text: "|-------------------------------+----------------------+----------------------+", tone: "dim" },
          { text: "| GPU 0: Omen 16 RTX Laptop GPU | Bus-Id 0000:01:00.0  | Volatile Uncorr. ECC |", tone: "default" },
          { text: "| 58C   P2   68W / 115W         |   4812MiB / 8192MiB  |      84%  Util       |", tone: "accent" },
          { text: "+-------------------------------+----------------------+----------------------+", tone: "dim" },
          { text: "| PID 4096  python3 src/train.py --model abmil --gated --max_patches 4096     |", tone: "default" },
          { text: "|   Dataset: PANDA 420 WSI · 3-Seed Test QWK = 0.7281 ± 0.0132 (Best: 0.7397) |", tone: "accent" },
          { text: "+-----------------------------------------------------------------------------+", tone: "dim" },
        ]);
        return true;
      }

      if (bin === "ls" || bin === "ll") {
        appendOutput(trimmed, [
          { text: "drwxr-xr-x  civiceye/             React 18 · Supabase RLS · YOLOv8 INT8 ONNX (12.5MB)", tone: "accent" },
          { text: "drwxr-xr-x  prostate-mil-project/ PyTorch 2.0 · Gated ABMIL & CLAM-SB · 0.728 QWK", tone: "sky" },
          { text: "drwxr-xr-x  agripulse-ai/         Offline WebGPU PWA · Bottle-Cap Math · NexHack IITM", tone: "default" },
          { text: "drwxr-xr-x  metrik/               SIH26036 Legal Metrology · FastAPI OCR · SHA256", tone: "default" },
          { text: "-rw-r--r--  resume.pdf            Live Supabase-synced resume -> run `cd /resume`", tone: "amber" },
        ]);
        return true;
      }

      if (bin === "schedule" || bin === "timetable") {
        const live = getLiveScheduleStatus("G1", new Date());
        const dOrder = new Date().getDay() >= 1 && new Date().getDay() <= 5 ? new Date().getDay() : 1;
        const rows = SECTION_G_SLOTS.filter((s) => s.day === dOrder && (!s.subBatch || s.subBatch === "G1"));
        appendOutput(trimmed, [
          {
            text: live.currentSlot
              ? `[LIVE NOW] ${live.currentSlot.courseCode} (${live.currentSlot.courseTitle}) @ ${live.currentSlot.room}`
              : `[NEXT UP]  ${live.nextSlot.courseCode} (${live.nextSlot.dayName} ${live.nextSlot.start}) @ ${live.nextSlot.room}`,
            tone: "accent",
          },
          ...rows.map((r) => ({
            text: `  ${r.start}-${r.end}  ${r.courseCode.padEnd(10)}  ${r.room.padEnd(12)}  ${r.courseTitle}`,
            tone: "default" as const,
          })),
        ]);
        return true;
      }

      if (bin === "git") {
        appendOutput(trimmed, [
          { text: "* a84c12e (HEAD -> main) feat(3d): CAD Nothing Phone (2) 5-zone Glyph + Nothing Ear SFX gate", tone: "accent" },
          { text: "* 7f31b04 feat(cv): CivicLENS YOLOv8 INT8 (12.5MB) triage sandbox + build logs", tone: "sky" },
          { text: "* d60c62a feat(mil): 3-seed PANDA ABMIL telemetry + Windows 11 Omen 16 + Marks OCR", tone: "default" },
        ]);
        return true;
      }

      if (bin === "ping") {
        const key = arg || "civiceye";
        const url = PING_TARGETS[key];
        if (!url) {
          appendOutput(trimmed, [
            { text: `ping: unknown host '${key}'. Try: ping civiceye | ping archispace | ping metrik | ping github`, tone: "err" },
          ]);
          return true;
        }
        appendOutput(trimmed, [{ text: `PING ${key} (${url}) 3 HTTP probes...`, tone: "sky" }]);
        const rtts: number[] = [];
        for (let i = 0; i < 3; i++) {
          const t0 = performance.now();
          try {
            await fetch(`${url}${url.includes("?") ? "&" : "?"}_t=${Date.now()}_${i}`, {
              mode: "no-cors",
              cache: "no-store",
            });
            rtts.push(Math.max(1, Math.round(performance.now() - t0)));
          } catch {
            rtts.push(-1);
          }
        }
        const ok = rtts.filter((x) => x > 0);
        appendOutput(
          undefined,
          ok.length
            ? [
                ...rtts.map((ms, idx) => ({
                  text: `  seq=${idx + 1} status=REACHABLE time=${ms} ms`,
                  tone: "default" as const,
                })),
                {
                  text: `--- ${key} statistics: 3 transmitted, ${ok.length} received, avg=${Math.round(ok.reduce((a, b) => a + b, 0) / ok.length)}ms ---`,
                  tone: "accent",
                },
              ]
            : [{ text: `--- ${key} unreachable from current network ---`, tone: "err" }],
        );
        return true;
      }

      if (bin === "mute" || bin === "unmute") {
        const enable = bin === "unmute";
        setEarCaseAudioEnabled(enable, true);
        dispatchDeskCommand({ type: "set_earbuds_case", open: enable });
        appendOutput(trimmed, [
          {
            text: enable
              ? "[nothing-ear] Case OPENED -> minimalistic UI & desk sound effects ENABLED."
              : "[nothing-ear] Case SEALED -> all UI & desk sound effects MUTED.",
            tone: enable ? "accent" : "amber",
          },
        ]);
        return true;
      }

      if (bin === "archive" || bin === "jarvis") {
        runOnDesk(() => dispatchDeskCommand({ type: "toggle_archive_mode" }));
        return true;
      }

      if (bin === "glyph") {
        runOnDesk(() => {
          dispatchDeskCommand({ type: "set_camera_preset", preset: "phone" });
          dispatchDeskCommand({ type: "trigger_glyph_wave" });
        });
        return true;
      }

      if (bin === "weather" && arg && ["clear", "monsoon", "dusk"].includes(arg)) {
        runOnDesk(() =>
          dispatchDeskCommand({ type: "set_window_weather", weather: arg as WindowWeather }),
        );
        return true;
      }

      if (bin === "cam" && arg && ["overview", "laptop", "monitor", "phone", "earbuds", "printer"].includes(arg)) {
        runOnDesk(() =>
          dispatchDeskCommand({ type: "set_camera_preset", preset: arg as CameraPreset }),
        );
        return true;
      }

      return false;
    },
    [appendOutput, runOnDesk],
  );

  const onInputKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (filteredFzf.length > 0 && histCursor === -1) {
        e.preventDefault();
        setFzfIdx((i) => (i + 1) % filteredFzf.length);
      } else if (histCursor >= 0) {
        e.preventDefault();
        const nextIdx = histCursor - 1;
        setHistCursor(nextIdx);
        setInput(nextIdx >= 0 ? cmdHistory[nextIdx] : "");
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (input.trim() && filteredFzf.length > 0 && fzfIdx > 0) {
        setFzfIdx((i) => Math.max(0, i - 1));
      } else if (cmdHistory.length > 0) {
        const nextIdx = Math.min(cmdHistory.length - 1, histCursor + 1);
        setHistCursor(nextIdx);
        setInput(cmdHistory[nextIdx]);
      }
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const target = filteredFzf[fzfIdx];
      if (target) {
        setInput(target.cmd);
        playTerminalKey(false);
      }
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      playTerminalKey(true);
      const raw = input.trim();
      if (raw) {
        setCmdHistory((prev) => [raw, ...prev.filter((x) => x !== raw)].slice(0, 24));
      }
      setHistCursor(-1);

      // 1. Try executing as a real built-in shell command first
      const handled = await executeRawShell(raw);
      if (handled) {
        setInput("");
        return;
      }

      // 2. Otherwise run the highlighted fzf script match!
      const match = filteredFzf[fzfIdx];
      if (match) {
        setInput("");
        match.exec();
        return;
      }

      appendOutput(raw, [
        {
          text: `zsh: command not found: ${raw}. Type 'help' for built-ins or filter scripts below.`,
          tone: "err",
        },
      ]);
      setInput("");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={() => {
            playUiModal(false);
            setOpen(false);
          }}
          className="fixed inset-0 z-[75] flex items-start justify-center bg-black/80 px-3 pt-[7vh] backdrop-blur-md sm:px-4 sm:pt-[9vh]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-xl border border-accent/30 bg-[#050807] font-mono shadow-[0_40px_130px_rgba(0,0,0,0.92),0_0_40px_rgba(99,242,166,0.08)]"
          >
            {/* Authentic Linux / tmux Terminal Header Bar */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#0b110e] px-3.5 py-2 text-[11px]">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Close terminal"
                    onClick={() => {
                      playUiModal(false);
                      setOpen(false);
                    }}
                    className="h-2.5 w-2.5 rounded-full bg-[#ff5f56] hover:brightness-110"
                  />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]/80" />
                </div>
                <span className="text-accent font-semibold">tmux [0:zsh*]</span>
                <span className="hidden text-white/45 sm:inline">archit@omen16:~/archispace (git:main)</span>
              </div>

              <div className="flex items-center gap-2 text-[10px]">
                <span
                  className={`rounded px-1.5 py-0.5 ${
                    getEarCaseAudioEnabled()
                      ? "bg-accent/15 text-accent"
                      : "bg-red-500/15 text-red-300"
                  }`}
                >
                  {getEarCaseAudioEnabled() ? "EAR:OPEN" : "EAR:MUTED"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playUiModal(false);
                    setOpen(false);
                  }}
                  className="rounded border border-white/15 px-1.5 py-0.5 text-white/55 hover:text-white"
                >
                  ESC
                </button>
              </div>
            </div>

            {/* Scrollable Terminal Output Buffer */}
            <div
              ref={scrollRef}
              onClick={() => inputRef.current?.focus()}
              className="max-h-[215px] overflow-y-auto border-b border-white/10 bg-[#040706] px-4 py-3 text-[11.5px] leading-relaxed"
            >
              {buffer.length === 0 ? (
                <p className="text-white/30"># buffer cleared — type &apos;help&apos; or &apos;neofetch&apos;</p>
              ) : (
                buffer.map((entry) => (
                  <div key={entry.id} className="mb-2 last:mb-0">
                    {entry.cmd && (
                      <div className="flex items-center gap-1.5 text-white/90">
                        <span className="text-accent">archit@omen16</span>
                        <span className="text-white/40">:</span>
                        <span className="text-sky2">~/archispace</span>
                        <span className="text-white/50">$</span>
                        <span>{entry.cmd}</span>
                      </div>
                    )}
                    {entry.lines.map((ln, idx) => (
                      <pre
                        key={idx}
                        className={`whitespace-pre-wrap break-words font-mono text-[11px] ${
                          ln.tone === "accent"
                            ? "text-accent"
                            : ln.tone === "sky"
                              ? "text-sky2"
                              : ln.tone === "amber"
                                ? "text-amber-300"
                                : ln.tone === "err"
                                  ? "text-red-400"
                                  : ln.tone === "dim"
                                    ? "text-white/45"
                                    : "text-[#d5e5dc]"
                        }`}
                      >
                        {ln.text}
                      </pre>
                    ))}
                  </div>
                ))
              )}

              {/* Quick clickable CLI chips */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-white/30"># try:</span>
                {[
                  "ask how does civiceye quantize yolo?",
                  "man abmil",
                  "man shopongo",
                  "focus",
                  "pomo 25 23MAT116",
                  "neofetch",
                  "nvidia-smi",
                ].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      playTerminalKey(true);
                      void executeRawShell(c);
                    }}
                    className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-accent/85 transition hover:border-accent/45 hover:bg-accent/10"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Interactive Zsh Prompt Line */}
            <div className="flex items-center gap-1.5 border-b border-white/10 bg-[#080d0b] px-4 py-3 text-[12.5px]">
              <span className="shrink-0 font-semibold text-accent">archit@omen16</span>
              <span className="shrink-0 text-white/40">:</span>
              <span className="shrink-0 text-sky2">~/archispace</span>
              <span className="shrink-0 text-white/60">$</span>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  playTerminalKey(false);
                }}
                onKeyDown={onInputKeyDown}
                spellCheck={false}
                autoComplete="off"
                placeholder="type command (neofetch, ping civiceye, 34/42) or fuzzy-search..."
                className="ml-1 w-full bg-transparent font-mono text-[12.5px] text-white caret-[#63f2a6] outline-none placeholder:text-white/25"
              />
            </div>

            {/* tmux Split Pane: Live fzf Fuzzy Script Matcher */}
            <div className="bg-[#050807] px-3 py-2.5">
              <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] tracking-[0.14em] text-white/40">
                <span>
                  ── FZF SCRIPTS [{filteredFzf.length}/{fzfScripts.length}] ──
                </span>
                <span className="hidden sm:inline">TAB AUTOCOMPLETE · ↑/↓ SELECT · ENTER RUN</span>
              </div>

              {filteredFzf.length === 0 ? (
                <div className="px-2 py-4 text-[11px] text-white/45">
                  No script matched &ldquo;{input}&rdquo; — press <b className="text-accent">Enter</b> to execute in zsh.
                </div>
              ) : (
                <div className="max-h-[210px] space-y-0.5 overflow-y-auto">
                  {filteredFzf.map((item, idx) => {
                    const selected = idx === fzfIdx;
                    return (
                      <button
                        key={item.cmd}
                        type="button"
                        onMouseEnter={() => setFzfIdx(idx)}
                        onClick={() => item.exec()}
                        className={`flex w-full items-center justify-between gap-3 rounded px-2.5 py-1.5 text-left text-[11.5px] transition ${
                          selected
                            ? "bg-accent/15 text-white"
                            : "text-white/65 hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className={selected ? "text-accent font-bold" : "text-white/25"}>
                            {selected ? "❯" : " "}
                          </span>
                          <span className="shrink-0 font-semibold text-accent">{item.cmd}</span>
                          <span className="hidden shrink-0 text-[10.5px] text-sky2/80 sm:inline">
                            {item.flag}
                          </span>
                          <span className="truncate text-[11px] text-white/55">— {item.desc}</span>
                        </div>
                        {selected && (
                          <span className="shrink-0 text-[10px] text-accent">[ENTER]</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
