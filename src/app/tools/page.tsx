"use client";

import { useState } from "react";
import Link from "next/link";
import AmritaAcademicWorkbench from "@/components/AmritaAcademicWorkbench";
import SectionGTimetable from "@/components/SectionGTimetable";
import PomodoroStudyPanel from "@/components/PomodoroStudyPanel";
import { createDefaultSem1Courses, type CourseRecord } from "@/lib/amrita-grading";
import { Calculator, Clock, Lock } from "lucide-react";

export default function ToolsPage() {
  const [courses, setCourses] = useState<CourseRecord[]>(() => createDefaultSem1Courses(false));

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-5 pb-28 pt-32 sm:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.28em] text-accent">
            <Calculator size={14} /> PUBLIC ACADEMIC SUITE · NO LOGIN REQUIRED
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
            Amrita Marks OCR &amp; Relative SGPA.
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mist">
            Upload a screenshot from <span className="font-mono text-xs text-white/85">students.amrita.edu/client/mark</span> to auto-fill your quizzes, labs, and mid-terms, calibrate against the live Section-G crowd curve, and check today&apos;s live timetable.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="#timetable"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs text-white/80 transition hover:bg-white/[0.09]"
          >
            <Clock size={13} className="text-accent" /> Live Section-G Timetable
          </a>
          <Link
            href="/owner"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs text-white/80 transition hover:bg-white/[0.09]"
          >
            <Lock size={13} className="text-accent" /> Archit&apos;s Owner Login
          </Link>
        </div>
      </div>

      <PomodoroStudyPanel />

      <AmritaAcademicWorkbench mode="public" courses={courses} onCoursesChange={setCourses} />

      <SectionGTimetable mode="public" />
    </main>
  );
}
