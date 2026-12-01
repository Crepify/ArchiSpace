"use client";

import { useEffect, useMemo, useState } from "react";
import {
  TIMETABLE_META,
  getIstClock,
  getLiveScheduleStatus,
  getSlotsForSubBatch,
  type LabSubBatch,
} from "@/data/timetable";
import {
  Clock,
  MapPin,
  FlaskConical,
  BookOpen,
  Image as ImageIcon,
  Check,
  X,
} from "lucide-react";

type Props = {
  mode?: "public" | "owner";
  onLogAttendance?: (courseCode: string, attended: boolean) => void;
};

const DAYS: Array<{ day: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { day: 1, label: "Monday" },
  { day: 2, label: "Tuesday" },
  { day: 3, label: "Wednesday" },
  { day: 4, label: "Thursday" },
  { day: 5, label: "Friday" },
];

export default function SectionGTimetable({ mode = "public", onLogAttendance }: Props) {
  const [subBatch, setSubBatch] = useState<LabSubBatch>("G1");
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [now, setNow] = useState<Date>(() => new Date());
  const [showOriginalImage, setShowOriginalImage] = useState(false);
  const [loggedSlotKey, setLoggedSlotKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("archispace-sec-g-batch");
      if (saved === "G1" || saved === "G2") setSubBatch(saved);
    } catch {
      // ignore storage errors
    }
    const clk = getIstClock(new Date());
    if (clk.dayOfWeek >= 1 && clk.dayOfWeek <= 5) {
      setSelectedDay(clk.dayOfWeek as 1 | 2 | 3 | 4 | 5);
    }
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const changeBatch = (b: LabSubBatch) => {
    setSubBatch(b);
    try {
      localStorage.setItem("archispace-sec-g-batch", b);
    } catch {
      // ignore
    }
  };

  const live = useMemo(() => getLiveScheduleStatus(subBatch, now), [subBatch, now]);
  const daySlots = useMemo(
    () => getSlotsForSubBatch(subBatch).filter((s) => s.day === selectedDay),
    [subBatch, selectedDay],
  );

  return (
    <section id="timetable" className="scroll-mt-28 rounded-4xl border border-white/10 bg-panel p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-accent">
            <Clock size={13} /> {TIMETABLE_META.section.toUpperCase()} · HOME ROOM {TIMETABLE_META.homeRoom} · {live.istTimeLabel}
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Live Section-G Timetable &amp; Next Class HUD.
          </h2>
          <p className="mt-1 text-xs text-mist">
            {TIMETABLE_META.campus} · Advisors: {TIMETABLE_META.advisors}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* G1 / G2 Lab Batch Switcher */}
          <div className="inline-flex rounded-full border border-white/12 bg-black/50 p-1 text-xs">
            {(["G1", "G2"] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => changeBatch(b)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] transition ${
                  subBatch === b ? "bg-accent font-bold text-black" : "text-white/65 hover:text-white"
                }`}
              >
                Batch {b}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowOriginalImage((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs text-white/80 hover:bg-white/[0.09]"
          >
            <ImageIcon size={13} className="text-accent" />
            {showOriginalImage ? "Hide official sheet" : "Official timetable sheet"}
          </button>
        </div>
      </div>

      {/* Live / Up Next Banner */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-accent/30 bg-[radial-gradient(320px_140px_at_0%_0%,rgba(99,242,166,0.14),transparent_70%),rgba(0,0,0,0.35)] p-5">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-accent">
            <span>{live.currentSlot ? "● IN SESSION RIGHT NOW" : "CURRENT STATUS"}</span>
            <span>{live.istDayLabel.toUpperCase()}</span>
          </div>
          {live.currentSlot ? (
            <div className="mt-2">
              <h3 className="text-lg font-semibold">
                {live.currentSlot.courseCode} · {live.currentSlot.courseTitle}
              </h3>
              <p className="mt-1 text-xs text-white/65">
                {live.currentSlot.start}–{live.currentSlot.end} IST · Room {live.currentSlot.room} · {live.minutesRemainingInCurrent}m remaining
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${live.progressPct ?? 20}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="mt-2">
              <h3 className="text-lg font-semibold text-white/90">No live lecture in session</h3>
              <p className="mt-1 text-xs text-mist">
                Break, self-study, or off-hours in Bengaluru ({live.istTimeLabel}).
              </p>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-black/35 p-5">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-sky2">
            <span>UP NEXT ({subBatch})</span>
            <span>
              {live.nextIsToday
                ? `STARTS IN ${live.minutesUntilNext} MIN`
                : `${live.nextSlot.dayName.toUpperCase()} ${live.nextSlot.start}`}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-semibold">
            {live.nextSlot.courseCode} · {live.nextSlot.courseTitle}
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-white/60">
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} className="text-accent" /> {live.nextSlot.room}
            </span>
            <span>
              {live.nextSlot.start}–{live.nextSlot.end} IST
            </span>
            <span>Slot {live.nextSlot.slotLetter}</span>
          </p>
        </div>
      </div>

      {showOriginalImage && (
        <div className="mt-5 overflow-hidden rounded-3xl border border-white/15 bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/legacy/timetable.png"
            alt="Official Section G AI&DS Timetable"
            className="mx-auto max-h-[460px] w-auto object-contain"
          />
        </div>
      )}

      {/* Day Selector Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {DAYS.map((d) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setSelectedDay(d.day)}
            className={`rounded-full px-4 py-2 text-xs font-medium transition ${
              selectedDay === d.day
                ? "bg-accent text-black"
                : "border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/[0.09]"
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      {/* Slots Grid */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {daySlots.map((slot) => {
          const isLive = live.currentSlot?.id === slot.id;
          return (
            <div
              key={slot.id}
              className={`flex flex-col justify-between rounded-3xl border p-4 transition ${
                isLive
                  ? "border-accent/60 bg-accent/10"
                  : "border-white/10 bg-black/35 hover:border-white/20"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-accent">
                    {slot.start} – {slot.end}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                      slot.type === "Lab"
                        ? "bg-sky2/15 text-sky2"
                        : "bg-white/[0.07] text-white/70"
                    }`}
                  >
                    {slot.type === "Lab" ? <FlaskConical size={11} /> : <BookOpen size={11} />}
                    {slot.slotLetter}
                  </span>
                </div>

                <h4 className="mt-2 text-sm font-semibold text-white/95">
                  {slot.courseCode} · {slot.courseTitle}
                </h4>
                <p className="mt-1 text-xs text-white/55">{slot.faculty}</p>
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-white/75">
                  <MapPin size={11} className="text-accent" /> Room {slot.room}
                </p>
              </div>

              {mode === "owner" && onLogAttendance && (
                <div className="mt-4 flex items-center gap-2 border-t border-white/[0.08] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onLogAttendance(slot.courseCode, true);
                      setLoggedSlotKey(`${slot.id}-p`);
                      setTimeout(() => setLoggedSlotKey(null), 1600);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-accent/15 py-1.5 text-[11px] font-medium text-accent hover:bg-accent/25"
                  >
                    <Check size={12} />
                    {loggedSlotKey === `${slot.id}-p` ? "Logged!" : "Log Present"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLogAttendance(slot.courseCode, false);
                      setLoggedSlotKey(`${slot.id}-a`);
                      setTimeout(() => setLoggedSlotKey(null), 1600);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-white/[0.06] py-1.5 text-[11px] text-white/75 hover:bg-white/[0.12]"
                  >
                    <X size={12} />
                    {loggedSlotKey === `${slot.id}-a` ? "Logged" : "Missed"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
