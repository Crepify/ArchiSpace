"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AMRITA_GRADE_POINTS,
  ORDERED_GRADES,
  RELATIVE_CURVE_PRESETS,
  WEIGHT_SCHEMES,
  computeAttendanceAdvice,
  computeCourseStanding,
  computeSemesterSgpa,
  createDefaultSem1Courses,
  mergeParsedRowsIntoCourses,
  normalPdf,
  parseAmritaMarksText,
  type CourseRecord,
  type CurvePresetId,
  type MarkEntry,
  type ParsedPortalRow,
  type WeightSchemeId,
} from "@/lib/amrita-grading";
import {
  Upload,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  ClipboardPaste,
  Sliders,
  TrendingUp,
  CalendarCheck,
  Target,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type CrowdStatRow = {
  course_code: string;
  sample_count: number;
  class_mean: number;
  class_sd: number;
  midterm_avg: number | null;
};

async function getOrCreateAnonFingerprint(): Promise<string> {
  const key = "archispace-anon-crowd-fp-v1";
  let raw = "";
  try {
    raw = localStorage.getItem(key) || "";
    if (!raw) {
      const arr = new Uint8Array(32);
      crypto.getRandomValues(arr);
      raw = Array.from(arr)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      localStorage.setItem(key, raw);
    }
  } catch {
    raw = `${Date.now()}-${Math.random()}`;
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

type Props = {
  mode: "public" | "owner";
  courses: CourseRecord[];
  onCoursesChange: (next: CourseRecord[]) => void;
  minAttendance?: number;
  targetCgpa?: number;
};

function BellCurveChart({
  mean,
  sd,
  score,
  cutoffs,
}: {
  mean: number;
  sd: number;
  score: number | null;
  cutoffs: Record<string, number>;
}) {
  const width = 560;
  const height = 175;
  const padX = 24;
  const padTop = 22;
  const padBot = 28;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBot;

  const xPos = (val: number) => padX + (Math.max(0, Math.min(100, val)) / 100) * plotW;
  const maxY = normalPdf(mean, mean, sd) || 0.04;
  const yPos = (val: number) => padTop + plotH - (normalPdf(val, mean, sd) / maxY) * plotH;

  const pathD = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= 100; x += 1) {
      pts.push(`${x === 0 ? "M" : "L"}${xPos(x).toFixed(1)},${yPos(x).toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mean, sd]);

  const areaD = `${pathD} L${xPos(100).toFixed(1)},${padTop + plotH} L${xPos(0).toFixed(1)},${padTop + plotH} Z`;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Relative grading Gaussian bell curve">
        <defs>
          <linearGradient id="bellGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ff5f57" stopOpacity="0.16" />
            <stop offset="45%" stopColor="#56ccf2" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#63f2a6" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* Baseline */}
        <line
          x1={padX}
          y1={padTop + plotH}
          x2={width - padX}
          y2={padTop + plotH}
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="1"
        />

        {/* Cutoff dashed verticals */}
        {ORDERED_GRADES.map((g) => {
          const cx = xPos(cutoffs[g]);
          return (
            <g key={g}>
              <line
                x1={cx}
                y1={padTop}
                x2={cx}
                y2={padTop + plotH}
                stroke="rgba(255,255,255,0.14)"
                strokeDasharray="3 3"
              />
              <text
                x={cx + 2}
                y={padTop + 10}
                fill="rgba(255,255,255,0.55)"
                fontSize="9"
                fontFamily="ui-monospace, monospace"
              >
                {g}
              </text>
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fill="rgba(255,255,255,0.38)"
                fontSize="8.5"
                fontFamily="ui-monospace, monospace"
              >
                {Math.round(cutoffs[g])}
              </text>
            </g>
          );
        })}

        {/* Bell curve area + stroke */}
        <path d={areaD} fill="url(#bellGrad)" />
        <path d={pathD} fill="none" stroke="#63f2a6" strokeWidth="2.2" />

        {/* Class Mean marker */}
        <line
          x1={xPos(mean)}
          y1={padTop}
          x2={xPos(mean)}
          y2={padTop + plotH}
          stroke="#56ccf2"
          strokeWidth="1.2"
          strokeDasharray="4 2"
        />
        <text
          x={xPos(mean)}
          y={height - 18}
          textAnchor="middle"
          fill="#56ccf2"
          fontSize="8.5"
          fontFamily="ui-monospace, monospace"
        >
          μ={Math.round(mean)}
        </text>

        {/* Student's Projected Score marker */}
        {score !== null && (
          <g>
            <line
              x1={xPos(score)}
              y1={padTop - 4}
              x2={xPos(score)}
              y2={padTop + plotH}
              stroke="#63f2a6"
              strokeWidth="2.2"
            />
            <circle cx={xPos(score)} cy={yPos(score)} r="5.5" fill="#63f2a6" stroke="#050505" strokeWidth="2" />
            <rect
              x={Math.min(width - 84, Math.max(8, xPos(score) - 38))}
              y={2}
              width="76"
              height="16"
              rx="8"
              fill="#63f2a6"
            />
            <text
              x={Math.min(width - 46, Math.max(46, xPos(score)))}
              y={13}
              textAnchor="middle"
              fill="#050505"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="ui-monospace, monospace"
            >
              YOU {score.toFixed(1)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export default function AmritaAcademicWorkbench({
  mode,
  courses,
  onCoursesChange,
  minAttendance = 75,
  targetCgpa = 9.0,
}: Props) {
  const [selectedCode, setSelectedCode] = useState<string>(courses[0]?.code || "23AID102");
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState<{
    ok: boolean;
    message: string;
    rows?: ParsedPortalRow[];
    previewUrl?: string;
  } | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [midAvgHelper, setMidAvgHelper] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Anonymous Section-G / Batch Crowd-Pool state
  const [crowdStats, setCrowdStats] = useState<Record<string, CrowdStatRow>>({});
  const [crowdBusy, setCrowdBusy] = useState(false);
  const [crowdMsg, setCrowdMsg] = useState<string | null>(null);

  const refreshCrowdStats = useCallback(async () => {
    try {
      const supabase = getSupabaseBrowserClient();
      const { data } = await supabase.rpc("get_crowd_course_stats", {
        p_term: "2026-27 Odd Sem",
      });
      if (Array.isArray(data)) {
        const map: Record<string, CrowdStatRow> = {};
        for (const r of data as CrowdStatRow[]) {
          map[r.course_code] = r;
        }
        setCrowdStats(map);
      }
    } catch {
      // silent offline fallback
    }
  }, []);

  useEffect(() => {
    refreshCrowdStats();
  }, [refreshCrowdStats]);

  const handleShareAnonymousPool = async () => {
    const evaluated = courses
      .map((c) => ({ course: c, st: computeCourseStanding(c) }))
      .filter(({ course, st }) => !course.passFail && st.hasEntries && st.projectedTotal100 !== null);

    if (!evaluated.length) {
      setCrowdMsg("Enter or OCR at least one graded course before contributing to the batch curve.");
      return;
    }

    setCrowdBusy(true);
    setCrowdMsg(null);
    try {
      const fp = await getOrCreateAnonFingerprint();
      const supabase = getSupabaseBrowserClient();
      await Promise.all(
        evaluated.map(({ course, st }) =>
          supabase.rpc("submit_crowd_course_score", {
            p_term: "2026-27 Odd Sem",
            p_course_code: course.code,
            p_section: "G",
            p_projected_total: Number((st.projectedTotal100 ?? 0).toFixed(2)),
            p_midterm_pct: st.midPct !== null ? Number(st.midPct.toFixed(2)) : null,
            p_fingerprint_hash: fp,
          }),
        ),
      );
      await refreshCrowdStats();
      setCrowdMsg(`Contributed ${evaluated.length} anonymized course totals to the live Section-G curve!`);
    } catch {
      setCrowdMsg("Could not reach live crowd pool right now.");
    } finally {
      setCrowdBusy(false);
    }
  };

  // Standalone Attendance & Planner widgets for public /tools convenience
  const [quickAtt, setQuickAtt] = useState({ attended: 28, held: 34, min: minAttendance });
  const [goalPlan, setGoalPlan] = useState({
    currentCgpa: 8.6,
    completedCredits: 24,
    futureCredits: 24,
    targetCgpa: targetCgpa,
  });

  useEffect(() => {
    if (courses.length && !courses.some((c) => c.code === selectedCode)) {
      setSelectedCode(courses[0].code);
    }
  }, [courses, selectedCode]);

  const activeCourse = courses.find((c) => c.code === selectedCode) || courses[0];
  const semesterSummary = useMemo(() => computeSemesterSgpa(courses), [courses]);

  const updateCourse = (code: string, updater: (c: CourseRecord) => CourseRecord) => {
    onCoursesChange(courses.map((c) => (c.code === code ? updater(c) : c)));
  };

  const handleImageFile = useCallback(
    async (file: File) => {
      setScanning(true);
      const previewUrl = URL.createObjectURL(file);
      setScanStatus({
        ok: true,
        message: "Reading Amrita portal table from screenshot (upscaling + OCR)…",
        previewUrl,
      });

      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/ocr-marks", { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to scan screenshot.");

        const rows: ParsedPortalRow[] = json.rows || [];
        if (!rows.length) {
          setScanStatus({
            ok: false,
            message:
              "No Amrita mark rows were detected in that image. Crop closer to the blue Course Name / Course Code table or paste copied portal rows.",
            previewUrl,
          });
          return;
        }

        const merged = mergeParsedRowsIntoCourses(courses, rows);
        onCoursesChange(merged);
        setSelectedCode(rows[0].courseCode);
        const uniqueCourses = new Set(rows.map((r) => r.courseCode)).size;
        setScanStatus({
          ok: true,
          message: `Auto-filled ${rows.length} mark entries across ${uniqueCourses} courses${
            json.termDetected ? ` · ${json.termDetected}` : ""
          }.`,
          rows,
          previewUrl,
        });
      } catch (err) {
        setScanStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not process screenshot.",
          previewUrl,
        });
      } finally {
        setScanning(false);
      }
    },
    [courses, onCoursesChange],
  );

  // Support Ctrl+V / Cmd+V screenshot paste anywhere on the page
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            handleImageFile(f);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleImageFile]);

  const handlePasteImport = () => {
    const parsed = parseAmritaMarksText(pasteText);
    if (!parsed.rows.length) {
      setScanStatus({
        ok: false,
        message: "Could not find Amrita portal rows in pasted text. Select the table on students.amrita.edu/client/mark and copy.",
      });
      return;
    }
    const merged = mergeParsedRowsIntoCourses(courses, parsed.rows);
    onCoursesChange(merged);
    setSelectedCode(parsed.rows[0].courseCode);
    setScanStatus({
      ok: true,
      message: `Imported ${parsed.rows.length} rows from pasted portal text${
        parsed.termDetected ? ` (${parsed.termDetected})` : ""
      }.`,
      rows: parsed.rows,
    });
    setShowPasteBox(false);
    setPasteText("");
  };

  const applyGlobalCurve = (preset: Exclude<CurvePresetId, "custom">) => {
    const meta = RELATIVE_CURVE_PRESETS[preset];
    onCoursesChange(
      courses.map((c) => ({
        ...c,
        curvePreset: preset,
        classMean: meta.mean,
        classSd: meta.sd,
      })),
    );
  };

  const activeStanding = activeCourse ? computeCourseStanding(activeCourse) : null;
  const attResult = computeAttendanceAdvice(quickAtt.attended, quickAtt.held, quickAtt.min);

  const neededFutureGpa = useMemo(() => {
    const { currentCgpa, completedCredits, futureCredits, targetCgpa: tgt } = goalPlan;
    if (futureCredits <= 0) return null;
    return (tgt * (completedCredits + futureCredits) - currentCgpa * completedCredits) / futureCredits;
  }, [goalPlan]);

  return (
    <div className="space-y-8">
      {/* ---------- 1. Amrita Portal Screenshot Auto-Fill & Paste Importer ---------- */}
      <section className="rounded-4xl border border-white/10 bg-panel p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-accent">
              <Sparkles size={13} /> AMRITA PORTAL SCREENSHOT OCR · AUTO-FILL
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Drop your <span className="text-accent">students.amrita.edu</span> marks screenshot.
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-mist">
              Open{" "}
              <a
                href="https://students.amrita.edu/client/mark?academic_term_id=14"
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-accent underline underline-offset-4"
              >
                students.amrita.edu/client/mark
              </a>
              , take a screenshot (or press <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px]">Ctrl+V</kbd> right here), and every Quiz, Assignment, Lab &amp; Mid-Term auto-populates into its course with relative grading.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPasteBox((s) => !s)}
              className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs text-white/85 transition hover:bg-white/[0.09]"
            >
              <ClipboardPaste size={14} className="text-accent" /> Paste portal text
            </button>
            {mode === "public" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onCoursesChange(createDefaultSem1Courses(true));
                    setScanStatus({
                      ok: true,
                      message: "Loaded sample 17-row Amrita 2026–27 Odd Sem dataset so you can test the relative curve.",
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2 text-xs font-medium text-accent transition hover:bg-accent/20"
                >
                  Load demo dataset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCoursesChange(createDefaultSem1Courses(false));
                    setScanStatus(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs text-white/65 transition hover:text-white"
                >
                  <RotateCcw size={13} /> Clear
                </button>
              </>
            )}
          </div>
        </div>

        {/* Upload / Drag-Drop Box */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleImageFile(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-8 text-center transition ${
            scanning
              ? "border-accent/60 bg-accent/[0.07]"
              : "border-white/15 bg-black/30 hover:border-accent/45 hover:bg-white/[0.03]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImageFile(f);
              e.target.value = "";
            }}
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Upload size={22} className={scanning ? "animate-bounce" : ""} />
          </div>
          <p className="mt-3 text-sm font-medium text-white/90">
            {scanning ? "Scanning screenshot & extracting marks…" : "Click to upload, drag & drop, or press Ctrl+V to paste screenshot"}
          </p>
          <p className="mt-1 font-mono text-[11px] text-white/45">
            Supports Amrita AUMS / MyAmrita mark sheets (PNG, JPG, WebP) · Zero Amrita password needed
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-white/45">
          <ShieldCheck size={14} className="shrink-0 text-accent/80" />
          <span>
            Why screenshot / copy-paste instead of password scraping? Amrita&apos;s SSO portal uses session tokens &amp; MFA — local OCR extracts 100% of your marks in ~2s without ever exposing your university password.
          </span>
        </div>

        {showPasteBox && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/50 p-4">
            <label className="block font-mono text-[10px] tracking-[0.2em] text-accent">
              PASTE COPIED TABLE FROM STUDENTS.AMRITA.EDU/CLIENT/MARK
            </label>
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"Elements of Computing - 1  23AID102  8.00  10.00  Continuous Assessment  Quiz 1\nElements of Computing - 1  23AID102  43.00  50.00  Mid-Term  Mid-Term"}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 font-mono text-xs text-white outline-none focus:border-accent"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="rounded-full px-4 py-1.5 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePasteImport}
                className="rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-black transition hover:brightness-110"
              >
                Auto-fill from text
              </button>
            </div>
          </div>
        )}

        {scanStatus && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
              scanStatus.ok
                ? "border-accent/30 bg-accent/[0.07] text-white/90"
                : "border-red-400/30 bg-red-500/10 text-red-200"
            }`}
          >
            <div className="flex items-center gap-3">
              {scanStatus.ok ? (
                <CheckCircle2 size={18} className="shrink-0 text-accent" />
              ) : (
                <AlertCircle size={18} className="shrink-0 text-red-400" />
              )}
              <span className="text-sm">{scanStatus.message}</span>
            </div>
            {scanStatus.rows && scanStatus.rows.length > 0 && (
              <span className="rounded-full bg-black/40 px-3 py-1 font-mono text-[11px] text-accent">
                {scanStatus.rows.length} rows parsed
              </span>
            )}
          </div>
        )}
      </section>

      {/* ---------- 2. Top Semester SGPA & Relative Curve Strip ---------- */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-accent/25 bg-[radial-gradient(280px_140px_at_0%_0%,rgba(99,242,166,0.14),transparent_70%),rgba(255,255,255,0.03)] p-6">
          <p className="font-mono text-[10px] tracking-[0.22em] text-accent">PREDICTED RELATIVE SGPA</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-4xl font-semibold tracking-tight">
              {semesterSummary.sgpa !== null ? semesterSummary.sgpa.toFixed(2) : "—"}
            </span>
            <span className="text-sm text-white/45">/ 10.00</span>
          </div>
          <p className="mt-2 text-xs text-mist">
            {semesterSummary.evaluatedCourses} courses graded · {semesterSummary.gradedCredits} / {semesterSummary.totalGpaCredits} GPA credits
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-panel p-6">
          <p className="font-mono text-[10px] tracking-[0.22em] text-white/45">QUALITY POINTS</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold">{semesterSummary.qualityPoints.toFixed(1)}</span>
            <span className="text-xs text-white/45">Σ (Cr × GP)</span>
          </div>
          <p className="mt-2 text-xs text-mist">Amrita R.16.2 scale (O=10, A+=9.5, A=9, B+=8…)</p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-panel p-6 sm:col-span-2">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] tracking-[0.22em] text-white/45">GLOBAL BATCH CURVE PRESET</p>
            <Sliders size={14} className="text-accent" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["tough", "moderate", "easy", "strict_abs"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyGlobalCurve(p)}
                className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs text-white/80 transition hover:border-accent/50 hover:bg-accent/10 hover:text-accent"
              >
                {RELATIVE_CURVE_PRESETS[p].label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-[11px] text-white/45">
            Applies to all courses at once — or customize Class Mean (μ) &amp; SD (σ) per course below.
          </p>
        </div>
      </section>

      {/* ---------- 3. Course-by-Course Overview + Deep Relative Grading Inspector ---------- */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Courses List */}
        <div className="space-y-2.5 lg:col-span-5">
          <div className="flex items-center justify-between px-1">
            <p className="font-mono text-[10px] tracking-[0.24em] text-white/45">COURSES ({courses.length})</p>
            <button
              type="button"
              onClick={() => {
                const idx = courses.length + 1;
                const code = `23NEW10${idx}`;
                onCoursesChange([
                  ...courses,
                  {
                    code,
                    name: `Custom Course ${idx}`,
                    credits: 3,
                    passFail: false,
                    includeGpa: true,
                    attended: 0,
                    held: 0,
                    weightScheme: "amrita_40_30_30",
                    curvePreset: "moderate",
                    classMean: 68,
                    classSd: 12,
                    expectedEndSemPct: 80,
                    entries: [],
                  },
                ]);
                setSelectedCode(code);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] text-white/80 hover:bg-white/[0.1]"
            >
              <Plus size={12} /> Add course
            </button>
          </div>

          {courses.map((c) => {
            const st = computeCourseStanding(c);
            const selected = c.code === activeCourse?.code;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => setSelectedCode(c.code)}
                className={`w-full rounded-3xl border p-4 text-left transition ${
                  selected
                    ? "border-accent/55 bg-accent/[0.08]"
                    : "border-white/10 bg-panel hover:border-white/25"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-accent">{c.code}</span>
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-white/55">
                        {c.credits} cr
                      </span>
                      {c.passFail && (
                        <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-white/55">
                          P/F
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-white/95">{c.name}</h3>
                    <p className="mt-1 text-xs text-white/50">
                      {st.hasEntries
                        ? `${c.entries.length} evals · Standing ${st.currentStandingPct?.toFixed(1)}% · Proj ${st.projectedTotal100?.toFixed(1)}/100`
                        : "No portal marks added yet"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-flex min-w-[42px] items-center justify-center rounded-xl px-2.5 py-1 font-mono text-sm font-bold ${
                        st.predictedGrade
                          ? "bg-accent text-black"
                          : "border border-white/10 bg-white/[0.03] text-white/35"
                      }`}
                    >
                      {st.predictedGrade || "—"}
                    </span>
                    {st.percentile !== null && !c.passFail && (
                      <p className="mt-1 font-mono text-[10px] text-white/45">
                        P{Math.round(st.percentile)}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Selected Course Marks + Relative Grading Engine */}
        {activeCourse && activeStanding && (
          <div className="space-y-5 rounded-4xl border border-white/10 bg-panel p-6 sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs tracking-[0.2em] text-accent">{activeCourse.code}</span>
                  {activeCourse.faculty && (
                    <span className="text-xs text-white/45">· {activeCourse.faculty}</span>
                  )}
                </div>
                <input
                  value={activeCourse.name}
                  onChange={(e) => updateCourse(activeCourse.code, (c) => ({ ...c, name: e.target.value }))}
                  className="mt-1 w-full bg-transparent text-xl font-semibold text-white outline-none focus:underline sm:text-2xl"
                  aria-label="Course title"
                />
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs text-white/60">
                  Credits
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={activeCourse.credits}
                    onChange={(e) =>
                      updateCourse(activeCourse.code, (c) => ({ ...c, credits: Number(e.target.value) || 0 }))
                    }
                    className="ml-2 w-14 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-center font-mono text-xs text-white"
                  />
                </label>
                <label className="text-xs text-white/60">
                  Manual override
                  <select
                    value={activeCourse.manualGrade || ""}
                    onChange={(e) =>
                      updateCourse(activeCourse.code, (c) => ({
                        ...c,
                        manualGrade: e.target.value || undefined,
                      }))
                    }
                    className="ml-2 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-xs text-white"
                  >
                    <option value="">Auto (Relative)</option>
                    {activeCourse.passFail ? (
                      <>
                        <option value="PASS">PASS</option>
                        <option value="FAIL">FAIL</option>
                      </>
                    ) : (
                      Object.entries(AMRITA_GRADE_POINTS).map(([g, p]) => (
                        <option key={g} value={g}>
                          {g} ({p})
                        </option>
                      ))
                    )}
                  </select>
                </label>
              </div>
            </div>

            {/* Component Standing Summary */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
                <p className="font-mono text-[10px] tracking-[0.16em] text-white/45">CONTINUOUS (CA)</p>
                <p className="mt-1 text-lg font-semibold">
                  {activeStanding.caPct !== null ? `${activeStanding.caPct.toFixed(1)}%` : "—"}
                </p>
                <p className="text-[11px] text-white/45">
                  {activeStanding.caMax > 0
                    ? `${activeStanding.caObtained.toFixed(2)} / ${activeStanding.caMax.toFixed(0)} raw`
                    : "Pending"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
                <p className="font-mono text-[10px] tracking-[0.16em] text-white/45">MID-TERM</p>
                <p className="mt-1 text-lg font-semibold">
                  {activeStanding.midPct !== null ? `${activeStanding.midPct.toFixed(1)}%` : "—"}
                </p>
                <p className="text-[11px] text-white/45">
                  {activeStanding.midMax > 0
                    ? `${activeStanding.midObtained.toFixed(2)} / ${activeStanding.midMax.toFixed(0)} raw`
                    : "Pending"}
                </p>
              </div>
              <div className="rounded-2xl border border-accent/25 bg-accent/[0.06] p-3.5">
                <p className="font-mono text-[10px] tracking-[0.16em] text-accent">PROJECTED / 100</p>
                <p className="mt-1 text-lg font-semibold text-white">
                  {activeStanding.projectedTotal100 !== null
                    ? `${activeStanding.projectedTotal100.toFixed(1)} / 100`
                    : "—"}
                </p>
                <p className="text-[11px] text-accent/85">
                  {activeStanding.predictedGrade
                    ? `Grade ${activeStanding.predictedGrade} (${activeStanding.predictedPoints} pts)${
                        activeStanding.zScore !== null
                          ? ` · ${activeStanding.zScore >= 0 ? "+" : ""}${activeStanding.zScore.toFixed(2)}σ`
                          : ""
                      }`
                    : "Add marks below"}
                </p>
              </div>
            </div>

            {/* Weighting Split + Expected End-Sem Slider */}
            <div className="grid gap-4 rounded-2xl border border-white/10 bg-black/30 p-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.18em] text-white/50">
                  COMPONENT WEIGHTING SPLIT
                </label>
                <select
                  value={activeCourse.weightScheme || "amrita_40_30_30"}
                  onChange={(e) =>
                    updateCourse(activeCourse.code, (c) => ({
                      ...c,
                      weightScheme: e.target.value as WeightSchemeId,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                >
                  {Object.entries(WEIGHT_SCHEMES).map(([id, w]) => (
                    <option key={id} value={id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-white/50">
                  <span>EXPECTED END-SEM SCORE</span>
                  <span className="text-accent">{activeCourse.expectedEndSemPct}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  step={1}
                  value={activeCourse.expectedEndSemPct}
                  onChange={(e) =>
                    updateCourse(activeCourse.code, (c) => ({
                      ...c,
                      expectedEndSemPct: Number(e.target.value),
                    }))
                  }
                  className="mt-2.5 w-full accent-[#63f2a6]"
                />
              </div>
            </div>

            {/* Relative Grading Bell Curve & Class Mean/SD Controls */}
            <div className="space-y-3 rounded-3xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp size={15} className="text-accent" />
                  <h4 className="text-sm font-semibold">Relative Grading Curve (Class μ &amp; σ)</h4>
                </div>
                <select
                  value={activeCourse.curvePreset}
                  onChange={(e) => {
                    const preset = e.target.value as CurvePresetId;
                    const meta = preset !== "custom" ? RELATIVE_CURVE_PRESETS[preset] : null;
                    updateCourse(activeCourse.code, (c) => ({
                      ...c,
                      curvePreset: preset,
                      classMean: meta ? meta.mean : c.classMean,
                      classSd: meta ? meta.sd : c.classSd,
                    }));
                  }}
                  className="rounded-full border border-white/15 bg-black/60 px-3 py-1 text-xs text-white"
                >
                  <option value="tough">Tough Paper (μ=58, σ=13)</option>
                  <option value="moderate">Typical Amrita Curve (μ=68, σ=12)</option>
                  <option value="easy">High-Scoring Batch (μ=76, σ=10)</option>
                  <option value="strict_abs">Absolute / Fixed Scale</option>
                  <option value="custom">Custom Class Mean &amp; SD</option>
                </select>
              </div>

              {/* Anonymous Section-G Live Crowd-Pool Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky2/25 bg-sky2/[0.06] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-white/85">
                  <Users size={14} className="shrink-0 text-sky2" />
                  {crowdStats[activeCourse.code] ? (
                    <span>
                      Section-G Crowd Pool (<b className="font-mono">{crowdStats[activeCourse.code].sample_count}</b> students):{" "}
                      <span className="font-mono text-accent">
                        μ={crowdStats[activeCourse.code].class_mean} · σ={crowdStats[activeCourse.code].class_sd}
                      </span>
                    </span>
                  ) : (
                    <span className="text-white/65">
                      No crowd-pooled μ/σ for <span className="font-mono text-white/90">{activeCourse.code}</span> yet — opt in anonymously to calibrate!
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {crowdStats[activeCourse.code] && (
                    <button
                      type="button"
                      onClick={() => {
                        const cs = crowdStats[activeCourse.code];
                        updateCourse(activeCourse.code, (c) => ({
                          ...c,
                          curvePreset: "custom",
                          classMean: Number(cs.class_mean),
                          classSd: Number(cs.class_sd),
                        }));
                      }}
                      className="rounded-full bg-accent px-3 py-1 text-[11px] font-medium text-black transition hover:brightness-110"
                    >
                      Use Crowd μ &amp; σ
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={crowdBusy}
                    onClick={handleShareAnonymousPool}
                    className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] text-white/85 transition hover:bg-white/10"
                  >
                    {crowdBusy ? "Pooling…" : "Pool My Scores Anonymously"}
                  </button>
                </div>
              </div>
              {crowdMsg && <p className="font-mono text-[11px] text-accent">{crowdMsg}</p>}

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs text-white/65">
                  Class Mean μ (/100)
                  <input
                    type="number"
                    min={35}
                    max={92}
                    value={activeStanding.effectiveMean}
                    onChange={(e) =>
                      updateCourse(activeCourse.code, (c) => ({
                        ...c,
                        curvePreset: "custom",
                        classMean: Number(e.target.value) || 68,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/12 bg-black/50 px-3 py-1.5 font-mono text-xs text-white"
                  />
                </label>
                <label className="text-xs text-white/65">
                  Std Dev σ (spread)
                  <input
                    type="number"
                    min={4}
                    max={25}
                    value={activeStanding.effectiveSd}
                    onChange={(e) =>
                      updateCourse(activeCourse.code, (c) => ({
                        ...c,
                        curvePreset: "custom",
                        classSd: Number(e.target.value) || 12,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/12 bg-black/50 px-3 py-1.5 font-mono text-xs text-white"
                  />
                </label>
                <label className="text-xs text-white/65">
                  Mid-Term Class Avg (/50)
                  <div className="mt-1 flex gap-1.5">
                    <input
                      type="number"
                      min={10}
                      max={50}
                      placeholder="e.g. 31"
                      value={midAvgHelper}
                      onChange={(e) => setMidAvgHelper(e.target.value)}
                      className="w-full rounded-xl border border-white/12 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = Number(midAvgHelper);
                        if (v >= 10 && v <= 50) {
                          updateCourse(activeCourse.code, (c) => ({
                            ...c,
                            curvePreset: "custom",
                            classMean: Math.round((v / 50) * 100),
                          }));
                        }
                      }}
                      className="rounded-xl bg-white/10 px-2.5 text-[11px] text-accent hover:bg-white/15"
                    >
                      Set
                    </button>
                  </div>
                </label>
              </div>

              <BellCurveChart
                mean={activeStanding.effectiveMean}
                sd={activeStanding.effectiveSd}
                score={activeStanding.projectedTotal100}
                cutoffs={activeStanding.cutoffs}
              />

              {/* End-Sem Required Target Matrix */}
              {!activeCourse.passFail && activeStanding.hasEntries && activeCourse.weightScheme !== "ca_only" && (
                <div className="pt-1">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-white/45">
                    END-SEMESTER SCORE NEEDED FOR EACH GRADE (AT THIS CURVE)
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {ORDERED_GRADES.map((g) => {
                      const req = activeStanding.requiredEndSemPctFor[g];
                      const impossible = req !== null && req > 100;
                      const clinched = req !== null && req <= 0;
                      return (
                        <div
                          key={g}
                          className={`rounded-xl border p-2 text-center ${
                            impossible
                              ? "border-white/5 bg-white/[0.01] opacity-45"
                              : "border-white/10 bg-black/40"
                          }`}
                        >
                          <div className="font-mono text-xs font-bold text-accent">{g}</div>
                          <div className="text-[10px] text-white/40">≥{Math.round(activeStanding.cutoffs[g])}</div>
                          <div className="mt-1 font-mono text-[11px] text-white/90">
                            {req === null
                              ? "—"
                              : clinched
                                ? "Safe"
                                : impossible
                                  ? ">100%"
                                  : `${req.toFixed(0)}%`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Individual Portal Mark Rows Table */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <p className="font-mono text-[10px] tracking-[0.2em] text-white/50">
                  EVALUATION ENTRIES ({activeCourse.entries.length})
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const nextEntry: MarkEntry = {
                      id: `manual-${Date.now()}`,
                      component: "Continuous Assessment",
                      exam: `Quiz ${activeCourse.entries.length + 1}`,
                      obtained: 8,
                      max: 10,
                    };
                    updateCourse(activeCourse.code, (c) => ({
                      ...c,
                      entries: [...c.entries, nextEntry],
                    }));
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.07] px-3 py-1 text-xs text-white/85 hover:bg-white/[0.12]"
                >
                  <Plus size={12} /> Add evaluation
                </button>
              </div>

              {activeCourse.entries.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/10 py-6 text-center text-xs text-white/45">
                  No marks entered for {activeCourse.code} yet. Upload a portal screenshot above or click &ldquo;Add evaluation&rdquo;.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeCourse.entries.map((entry, idx) => (
                    <div
                      key={entry.id || idx}
                      className="grid grid-cols-12 items-center gap-2 rounded-2xl border border-white/10 bg-black/35 px-3 py-2 text-xs"
                    >
                      <select
                        value={entry.component}
                        onChange={(e) =>
                          updateCourse(activeCourse.code, (c) => ({
                            ...c,
                            entries: c.entries.map((x, i) =>
                              i === idx ? { ...x, component: e.target.value } : x,
                            ),
                          }))
                        }
                        className="col-span-4 rounded-lg border border-white/10 bg-black/60 px-2 py-1.5 text-[11px] text-white/80"
                      >
                        <option value="Continuous Assessment">Continuous Assessment</option>
                        <option value="Mid-Term">Mid-Term</option>
                        <option value="End-Term">End-Term</option>
                      </select>

                      <input
                        value={entry.exam}
                        onChange={(e) =>
                          updateCourse(activeCourse.code, (c) => ({
                            ...c,
                            entries: c.entries.map((x, i) => (i === idx ? { ...x, exam: e.target.value } : x)),
                          }))
                        }
                        className="col-span-3 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-white"
                        aria-label="Exam name"
                      />

                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={entry.obtained}
                        onChange={(e) =>
                          updateCourse(activeCourse.code, (c) => ({
                            ...c,
                            entries: c.entries.map((x, i) =>
                              i === idx ? { ...x, obtained: Number(e.target.value) || 0 } : x,
                            ),
                          }))
                        }
                        className="col-span-2 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-right font-mono text-accent"
                        aria-label="Marks obtained"
                      />

                      <div className="col-span-2 flex items-center gap-1 font-mono text-white/55">
                        <span>/</span>
                        <input
                          type="number"
                          step="1"
                          min={1}
                          value={entry.max}
                          onChange={(e) =>
                            updateCourse(activeCourse.code, (c) => ({
                              ...c,
                              entries: c.entries.map((x, i) =>
                                i === idx ? { ...x, max: Math.max(1, Number(e.target.value) || 10) } : x,
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-white/10 bg-black/40 px-1.5 py-1.5 text-right text-white/85"
                          aria-label="Max marks"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateCourse(activeCourse.code, (c) => ({
                            ...c,
                            entries: c.entries.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="Remove entry"
                        className="col-span-1 flex justify-end text-white/35 hover:text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ---------- 4. Quick Attendance Buffer & CGPA Target Planner ---------- */}
      {mode === "public" && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-4xl border border-white/10 bg-panel p-6 sm:p-7">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-accent">
              <CalendarCheck size={14} /> ATTENDANCE BUFFER CALCULATOR
            </div>
            <h3 className="mt-2 text-xl font-semibold">75% Rule — Bunk Buffer or Recovery</h3>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <label className="text-xs text-white/60">
                Attended
                <input
                  type="number"
                  min={0}
                  value={quickAtt.attended}
                  onChange={(e) => setQuickAtt((p) => ({ ...p, attended: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-sm text-white"
                />
              </label>
              <label className="text-xs text-white/60">
                Classes Held
                <input
                  type="number"
                  min={0}
                  value={quickAtt.held}
                  onChange={(e) => setQuickAtt((p) => ({ ...p, held: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-sm text-white"
                />
              </label>
              <label className="text-xs text-white/60">
                Min %
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={quickAtt.min}
                  onChange={(e) => setQuickAtt((p) => ({ ...p, min: Number(e.target.value) || 75 }))}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-sm text-white"
                />
              </label>
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm">
              {attResult.pct === null ? (
                <span className="text-white/50">Enter valid attended ≤ held counts.</span>
              ) : (
                <div>
                  <span className="font-mono text-lg font-bold text-accent">{attResult.pct.toFixed(1)}%</span>
                  <span className="ml-2 text-white/75">
                    {attResult.mustAttend > 0
                      ? `Attend the next ${attResult.mustAttend} consecutive classes to reach ${quickAtt.min}%.`
                      : `On track — you can miss ${attResult.canMiss} upcoming classes and stay ≥ ${quickAtt.min}%.`}
                  </span>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-4xl border border-white/10 bg-panel p-6 sm:p-7">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-accent">
              <Target size={14} /> CGPA BACKWARD PLANNER
            </div>
            <h3 className="mt-2 text-xl font-semibold">What future SGPA hits your target?</h3>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="text-xs text-white/60">
                Current CGPA
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={goalPlan.currentCgpa}
                  onChange={(e) => setGoalPlan((p) => ({ ...p, currentCgpa: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-sm text-white"
                />
              </label>
              <label className="text-xs text-white/60">
                Done Credits
                <input
                  type="number"
                  min={0}
                  value={goalPlan.completedCredits}
                  onChange={(e) => setGoalPlan((p) => ({ ...p, completedCredits: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-sm text-white"
                />
              </label>
              <label className="text-xs text-white/60">
                Next Credits
                <input
                  type="number"
                  min={1}
                  value={goalPlan.futureCredits}
                  onChange={(e) => setGoalPlan((p) => ({ ...p, futureCredits: Number(e.target.value) || 1 }))}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-sm text-white"
                />
              </label>
              <label className="text-xs text-white/60">
                Target CGPA
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={goalPlan.targetCgpa}
                  onChange={(e) => setGoalPlan((p) => ({ ...p, targetCgpa: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-sm text-white"
                />
              </label>
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm">
              {neededFutureGpa === null ? (
                <span className="text-white/50">Enter positive future credits.</span>
              ) : neededFutureGpa > 10 ? (
                <span className="text-red-300">
                  Requires <b className="font-mono">{neededFutureGpa.toFixed(2)}</b> / 10 — not reachable in {goalPlan.futureCredits} credits alone. Increase future credits or adjust target.
                </span>
              ) : (
                <span className="text-white/80">
                  Required average across next {goalPlan.futureCredits} credits:{" "}
                  <b className="font-mono text-lg text-accent">{Math.max(0, neededFutureGpa).toFixed(2)} / 10</b>
                </span>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
