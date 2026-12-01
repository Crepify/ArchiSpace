"use client";

import { useEffect, useState } from "react";
import { Headphones, Pause, Play, RotateCcw, Timer } from "lucide-react";
import {
  STUDY_COURSES,
  formatPomodoroClock,
  getPomodoroState,
  resetPomodoro,
  setPomodoroCourse,
  startPomodoro,
  subscribePomodoro,
  togglePomodoroRun,
  type PomodoroState,
} from "@/lib/pomodoro-store";
import {
  getEarCaseAudioEnabled,
  getFocusSynthActive,
  setEarCaseAudioEnabled,
  setFocusSynthActive,
  subscribeFocusSynth,
} from "@/lib/jarvis-sfx";

export default function PomodoroStudyPanel() {
  const [pomo, setPomo] = useState<PomodoroState>(() => ({
    running: false,
    courseCode: "23MAT116",
    durationMins: 25,
    secondsLeft: 25 * 60,
    completedLogs: [],
  }));
  const [focusOn, setFocusOn] = useState(false);

  useEffect(() => {
    setPomo(getPomodoroState());
    setFocusOn(getFocusSynthActive());
    const unsubPomo = subscribePomodoro(setPomo);
    const unsubFocus = subscribeFocusSynth(setFocusOn);
    return () => {
      unsubPomo();
      unsubFocus();
    };
  }, []);

  const pct = Math.min(
    100,
    Math.max(0, ((pomo.durationMins * 60 - pomo.secondsLeft) / (pomo.durationMins * 60)) * 100),
  );

  return (
    <section className="mb-10 rounded-4xl border border-white/10 bg-panel p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.24em] text-amber-300">
            HARDWARE-SYNCED POMODORO STUDY SPRINT
          </p>
          <h2 className="mt-1 text-xl font-semibold">
            Deep-Work Timer · Synced with 3D Lamp, Portrait Monitor &amp; Nothing Ear
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !getFocusSynthActive();
            if (next && !getEarCaseAudioEnabled()) {
              setEarCaseAudioEnabled(true, true);
            }
            setFocusSynthActive(next);
          }}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-xs transition ${
            focusOn
              ? "border-accent bg-accent/15 font-semibold text-accent"
              : "border-white/12 bg-white/[0.04] text-white/75 hover:text-white"
          }`}
        >
          <Headphones size={14} /> {focusOn ? "Lo-Fi Rain Synth: ON" : "Enable Lo-Fi Rain Synth"}
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-black/40 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Timer size={22} className="text-amber-300" />
              <span className="font-mono text-4xl font-bold tracking-tight text-white">
                {formatPomodoroClock(pomo.secondsLeft)}
              </span>
              <span className="rounded-full bg-amber-400/15 px-3 py-1 font-mono text-xs text-amber-200">
                {pomo.courseCode}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {[25, 50, 5].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => resetPomodoro(mins, pomo.courseCode)}
                  className={`rounded-full px-3 py-1 font-mono text-xs transition ${
                    pomo.durationMins === mins
                      ? "bg-amber-300 font-bold text-black"
                      : "border border-white/10 bg-white/[0.04] text-white/65 hover:text-white"
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              style={{ width: `${pct}%` }}
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-accent transition-all duration-500"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <select
              value={pomo.courseCode}
              onChange={(e) => setPomodoroCourse(e.target.value)}
              className="rounded-full border border-white/12 bg-black/60 px-3.5 py-1.5 font-mono text-xs text-white outline-none focus:border-accent"
            >
              {STUDY_COURSES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  pomo.running ? togglePomodoroRun() : startPomodoro(pomo.durationMins, pomo.courseCode)
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-black transition hover:brightness-110"
              >
                {pomo.running ? <Pause size={13} /> : <Play size={13} />}
                {pomo.running ? "Pause Sprint" : "Start Sprint"}
              </button>
              <button
                type="button"
                onClick={() => resetPomodoro(pomo.durationMins, pomo.courseCode)}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-2 text-xs text-white/75 hover:text-white"
              >
                <RotateCcw size={13} /> Reset
              </button>
            </div>
          </div>
        </div>

        {/* Recent Completed Study Blocks */}
        <div className="rounded-3xl border border-white/10 bg-black/35 p-5 lg:col-span-5">
          <p className="font-mono text-[10px] tracking-[0.2em] text-white/45">
            COMPLETED SPRINT LOG ({pomo.completedLogs.length})
          </p>
          {pomo.completedLogs.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-white/45">
              Finish a 25m or 50m sprint to log study blocks by Amrita course code (syncs to{" "}
              <code className="text-accent">archispace_study_sessions</code> when logged into{" "}
              <code>/owner</code>).
            </p>
          ) : (
            <div className="mt-3 max-h-[125px] space-y-2 overflow-y-auto">
              {pomo.completedLogs.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs"
                >
                  <span className="text-accent font-semibold">{item.courseCode}</span>
                  <span className="text-white/75">{item.durationMins}m</span>
                  <span className="text-[10px] text-white/40">
                    {new Date(item.completedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
