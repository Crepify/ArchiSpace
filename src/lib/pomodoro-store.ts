"use client";

import { getSupabaseBrowserClient } from "./supabase";
import { playGlyphCascade } from "./jarvis-sfx";

export type PomodoroSessionLog = {
  id: string;
  courseCode: string;
  durationMins: number;
  completedAt: string;
};

export type PomodoroState = {
  running: boolean;
  courseCode: string;
  durationMins: number;
  secondsLeft: number;
  completedLogs: PomodoroSessionLog[];
};

const STORAGE_LOGS_KEY = "archispace:pomodoro-logs";
const EVENT_NAME = "archispace:pomodoro-update";

export const STUDY_COURSES = [
  { code: "23MAT116", label: "Linear Algebra" },
  { code: "23CSE111", label: "Problem Solving & C" },
  { code: "23MAT117", label: "Discrete Mathematics" },
  { code: "22AIE101", label: "Intro to AI & DS" },
  { code: "23EEE111", label: "Electrical & Electronics" },
  { code: "ML-ABMIL", label: "PyTorch MIL Research" },
];

let state: PomodoroState = {
  running: false,
  courseCode: "23MAT116",
  durationMins: 25,
  secondsLeft: 25 * 60,
  completedLogs: [],
};

let hydrated = false;
let intervalId: ReturnType<typeof setInterval> | null = null;

function hydrateIfNeeded() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) state.completedLogs = parsed;
    }
  } catch {
    // ignore storage read errors
  }
}

function emit() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<PomodoroState>(EVENT_NAME, { detail: { ...state } }));
}

async function recordCompletedSession(courseCode: string, durationMins: number) {
  const entry: PomodoroSessionLog = {
    id: Math.random().toString(36).slice(2, 10),
    courseCode,
    durationMins,
    completedAt: new Date().toISOString(),
  };
  state.completedLogs = [entry, ...state.completedLogs].slice(0, 30);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(state.completedLogs));
    } catch {}
  }

  // If the sole owner is authenticated, also persist to Supabase archispace_study_sessions
  try {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      await supabase.from("archispace_study_sessions").insert({
        course_code: courseCode,
        duration_mins: durationMins,
        note: "Hardware-synced Pomodoro sprint",
      });
    }
  } catch {
    // ignore if unauthenticated
  }
}

function ensureTicker() {
  if (intervalId) return;
  intervalId = setInterval(() => {
    if (!state.running) return;
    if (state.secondsLeft <= 1) {
      state.running = false;
      const doneCourse = state.courseCode;
      const doneMins = state.durationMins;
      state.secondsLeft = doneMins * 60;
      playGlyphCascade();
      void recordCompletedSession(doneCourse, doneMins).then(() => emit());
      emit();
      return;
    }
    state.secondsLeft -= 1;
    emit();
  }, 1000);
}

export function getPomodoroState(): PomodoroState {
  hydrateIfNeeded();
  return { ...state };
}

export function startPomodoro(durationMins = state.durationMins, courseCode = state.courseCode) {
  hydrateIfNeeded();
  ensureTicker();
  if (durationMins !== state.durationMins || state.secondsLeft <= 0) {
    state.durationMins = durationMins;
    state.secondsLeft = durationMins * 60;
  }
  state.courseCode = courseCode;
  state.running = true;
  emit();
}

export function togglePomodoroRun() {
  hydrateIfNeeded();
  ensureTicker();
  state.running = !state.running;
  emit();
}

export function resetPomodoro(durationMins = state.durationMins, courseCode = state.courseCode) {
  hydrateIfNeeded();
  state.running = false;
  state.durationMins = durationMins;
  state.courseCode = courseCode;
  state.secondsLeft = durationMins * 60;
  emit();
}

export function setPomodoroCourse(courseCode: string) {
  hydrateIfNeeded();
  state.courseCode = courseCode;
  emit();
}

export function subscribePomodoro(cb: (s: PomodoroState) => void): () => void {
  hydrateIfNeeded();
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    const ce = e as CustomEvent<PomodoroState>;
    if (ce.detail) cb(ce.detail);
  };
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

export function formatPomodoroClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
