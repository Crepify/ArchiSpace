// Amrita Vishwa Vidyapeetham — Marks Parser, Component Weighting & Relative Grading Engine
// Supports:
// 1. OCR & Copy-Paste parsing from https://students.amrita.edu/client/mark
// 2. Relative Grading (R.16.1 / R.16.2) via Gaussian (μ, σ) class curves + difficulty presets + manual cutoffs
// 3. Internal standing + End-Sem required score projections + Credit-weighted SGPA / CGPA

export const AMRITA_GRADE_POINTS: Record<string, number> = {
  O: 10,
  "A+": 9.5,
  A: 9,
  "B+": 8,
  B: 7,
  C: 6,
  P: 5,
  F: 0,
};

export const ORDERED_GRADES = ["O", "A+", "A", "B+", "B", "C", "P"] as const;
export type LetterGrade = (typeof ORDERED_GRADES)[number] | "F" | "PASS" | "FAIL";

export type CurvePresetId = "tough" | "moderate" | "easy" | "strict_abs" | "custom";

export const RELATIVE_CURVE_PRESETS: Record<
  Exclude<CurvePresetId, "custom">,
  { label: string; subtitle: string; mean: number; sd: number }
> = {
  tough: {
    label: "Tough Paper / Low Avg",
    subtitle: "μ = 58, σ = 13 · Heavy curve (e.g. EEE / Math tough batch)",
    mean: 58,
    sd: 13,
  },
  moderate: {
    label: "Typical Amrita Curve",
    subtitle: "μ = 68, σ = 12 · Standard B.Tech relative distribution",
    mean: 68,
    sd: 12,
  },
  easy: {
    label: "High-Scoring Batch",
    subtitle: "μ = 76, σ = 10 · High class average, tighter top cutoffs",
    mean: 76,
    sd: 10,
  },
  strict_abs: {
    label: "Absolute / Fixed Scale",
    subtitle: "Fixed reference cutoffs (O ≥ 90, A+ ≥ 85, A ≥ 75…)",
    mean: 70,
    sd: 12,
  },
};

export type WeightSchemeId = "amrita_40_30_30" | "amrita_45_25_30" | "amrita_50_50" | "ca_only";

export const WEIGHT_SCHEMES: Record<
  WeightSchemeId,
  { label: string; caWeight: number; midWeight: number; endWeight: number; note: string }
> = {
  amrita_40_30_30: {
    label: "40 CA + 30 Mid + 30 End",
    caWeight: 40,
    midWeight: 30,
    endWeight: 30,
    note: "Standard Amrita B.Tech theory/lab-integrated split",
  },
  amrita_45_25_30: {
    label: "45 CA/Lab + 25 Mid + 30 End",
    caWeight: 45,
    midWeight: 25,
    endWeight: 30,
    note: "Lab-heavy course weighting",
  },
  amrita_50_50: {
    label: "20 CA + 30 Mid + 50 End",
    caWeight: 20,
    midWeight: 30,
    endWeight: 50,
    note: "50% internals + 50% end-semester exam",
  },
  ca_only: {
    label: "100% Continuous / Practical",
    caWeight: 100,
    midWeight: 0,
    endWeight: 0,
    note: "Continuous evaluation course (e.g. MAOM / FIH)",
  },
};

export type MarkEntry = {
  id: string;
  component: string; // e.g. "Continuous Assessment" | "Mid-Term" | "End-Term"
  exam: string; // e.g. "Quiz 1", "Mid-Term", "Lab Evaluation 1"
  obtained: number;
  max: number;
};

export type CourseRecord = {
  code: string;
  name: string;
  slot?: string;
  credits: number;
  faculty?: string;
  passFail: boolean;
  includeGpa: boolean;
  attended: number;
  held: number;
  weightScheme?: WeightSchemeId;
  curvePreset: CurvePresetId;
  classMean: number;
  classSd: number;
  expectedEndSemPct: number;
  manualGrade?: string;
  customCutoffs?: Partial<Record<(typeof ORDERED_GRADES)[number], number>>;
  entries: MarkEntry[];
};

export type ParsedPortalRow = {
  courseName: string;
  courseCode: string;
  obtained: number;
  max: number;
  component: string;
  exam: string;
};

export const KNOWN_AMRITA_COURSES: {
  code: string;
  name: string;
  aliases: string[];
  slot: string;
  credits: number;
  faculty: string;
  passFail: boolean;
  includeGpa: boolean;
  defaultScheme: WeightSchemeId;
}[] = [
  {
    code: "23MAT106",
    name: "Mathematics for Intelligent Systems 1",
    aliases: ["mathematics for intelligent systems"],
    slot: "A",
    credits: 4,
    faculty: "Dr. Kesavulu Naidu V",
    passFail: false,
    includeGpa: true,
    defaultScheme: "amrita_40_30_30",
  },
  {
    code: "23PHY104",
    name: "Computational Mechanics 1",
    aliases: ["computational mechanics"],
    slot: "B",
    credits: 3,
    faculty: "Dr. Vineet Nair",
    passFail: false,
    includeGpa: true,
    defaultScheme: "amrita_40_30_30",
  },
  {
    code: "23AID101",
    name: "Computational Thinking",
    aliases: ["computational thinking"],
    slot: "C",
    credits: 3,
    faculty: "Dr. Sreevidya B",
    passFail: false,
    includeGpa: true,
    defaultScheme: "amrita_40_30_30",
  },
  {
    code: "23AID102",
    name: "Elements of Computing - 1",
    aliases: ["elements of computing"],
    slot: "D",
    credits: 3,
    faculty: "Ms. Arya R",
    passFail: false,
    includeGpa: true,
    defaultScheme: "amrita_40_30_30",
  },
  {
    code: "23EEE103",
    name: "Introduction to Electrical Engineering",
    aliases: ["introduction to electrical engineering", "electrical engineering"],
    slot: "E",
    credits: 3,
    faculty: "Ms. Lekshmi S",
    passFail: false,
    includeGpa: true,
    defaultScheme: "amrita_40_30_30",
  },
  {
    code: "23BIO112",
    name: "Introduction to Biological Data",
    aliases: ["introduction to biological data", "biological data"],
    slot: "F",
    credits: 3,
    faculty: "Dr. Vasavi C S",
    passFail: false,
    includeGpa: true,
    defaultScheme: "amrita_40_30_30",
  },
  {
    code: "22ADM101",
    name: "Foundations of Indian Heritage",
    aliases: ["foundations of indian heritage", "indian heritage"],
    slot: "G",
    credits: 2,
    faculty: "Dr. Saurabh Sharma",
    passFail: true,
    includeGpa: false,
    defaultScheme: "ca_only",
  },
  {
    code: "22AVP103",
    name: "Mastery over Mind (MAOM)",
    aliases: ["mastery over mind", "maom"],
    slot: "H",
    credits: 2,
    faculty: "Dr. Manju Khanna",
    passFail: false,
    includeGpa: true,
    defaultScheme: "ca_only",
  },
  {
    code: "23ENG101",
    name: "Technical Communication",
    aliases: ["technical communication"],
    slot: "I",
    credits: 3,
    faculty: "Dr. Revathy Hemachandran",
    passFail: false,
    includeGpa: true,
    defaultScheme: "amrita_40_30_30",
  },
];

export function createDefaultSem1Courses(withDemoMarks = false): CourseRecord[] {
  const base = KNOWN_AMRITA_COURSES.map((k) => ({
    code: k.code,
    name: k.name,
    slot: k.slot,
    credits: k.credits,
    faculty: k.faculty,
    passFail: k.passFail,
    includeGpa: k.includeGpa,
    attended: 0,
    held: 0,
    weightScheme: k.defaultScheme,
    curvePreset: (k.code === "23EEE103" ? "tough" : k.code === "22AVP103" ? "easy" : "moderate") as CurvePresetId,
    classMean: k.code === "23EEE103" ? 60 : k.code === "22AVP103" ? 76 : 68,
    classSd: k.code === "23EEE103" ? 13 : 12,
    expectedEndSemPct: 80,
    entries: [] as MarkEntry[],
  }));

  if (!withDemoMarks) return base;
  return mergeParsedRowsIntoCourses(base, DEMO_PORTAL_ROWS);
}

export const DEMO_PORTAL_ROWS: ParsedPortalRow[] = [
  { courseName: "Elements of Computing - 1", courseCode: "23AID102", obtained: 8.0, max: 10.0, component: "Continuous Assessment", exam: "Quiz 1" },
  { courseName: "Technical Communication", courseCode: "23ENG101", obtained: 9.5, max: 10.0, component: "Continuous Assessment", exam: "Assignment 1" },
  { courseName: "Elements of Computing - 1", courseCode: "23AID102", obtained: 43.0, max: 50.0, component: "Mid-Term", exam: "Mid-Term" },
  { courseName: "Introduction to Biological Data", courseCode: "23BIO112", obtained: 43.5, max: 50.0, component: "Mid-Term", exam: "Mid-Term" },
  { courseName: "Mathematics for Intelligent Systems 1", courseCode: "23MAT106", obtained: 7.0, max: 10.0, component: "Continuous Assessment", exam: "Quiz 1" },
  { courseName: "Mathematics for Intelligent Systems 1", courseCode: "23MAT106", obtained: 33.5, max: 50.0, component: "Mid-Term", exam: "Mid-Term" },
  { courseName: "Technical Communication", courseCode: "23ENG101", obtained: 35.5, max: 50.0, component: "Mid-Term", exam: "Mid-Term" },
  { courseName: "Introduction to Biological Data", courseCode: "23BIO112", obtained: 14.0, max: 20.0, component: "Continuous Assessment", exam: "Quiz 1" },
  { courseName: "Introduction to Electrical Engineering", courseCode: "23EEE103", obtained: 10.5, max: 15.0, component: "Continuous Assessment", exam: "Quiz 1" },
  { courseName: "Introduction to Electrical Engineering", courseCode: "23EEE103", obtained: 31.0, max: 50.0, component: "Mid-Term", exam: "Mid-Term" },
  { courseName: "Foundations of Indian Heritage", courseCode: "22ADM101", obtained: 40.0, max: 50.0, component: "Mid-Term", exam: "Mid-Term" },
  { courseName: "Technical Communication", courseCode: "23ENG101", obtained: 13.5, max: 15.0, component: "Continuous Assessment", exam: "Assignment 2" },
  { courseName: "Introduction to Biological Data", courseCode: "23BIO112", obtained: 9.5, max: 10.0, component: "Continuous Assessment", exam: "Lab Evaluation 1" },
  { courseName: "Elements of Computing - 1", courseCode: "23AID102", obtained: 8.0, max: 10.0, component: "Continuous Assessment", exam: "Quiz 2" },
  { courseName: "Elements of Computing - 1", courseCode: "23AID102", obtained: 6.0, max: 10.0, component: "Continuous Assessment", exam: "Lab Evaluation 2" },
  { courseName: "Introduction to Electrical Engineering", courseCode: "23EEE103", obtained: 10.0, max: 15.0, component: "Continuous Assessment", exam: "Quiz 2" },
  { courseName: "Mastery over Mind (MAOM)", courseCode: "22AVP103", obtained: 34.46, max: 40.0, component: "Continuous Assessment", exam: "Class Participation" },
];

/**
 * Normalizes OCR'd Amrita course codes (e.g. "23BI0112" -> "23BIO112", "23Bl10112" -> "23BIO112")
 * and cross-checks against the course title when available.
 */
export function normalizeAmritaCourseCode(rawCode: string, courseTitleHint = ""): { code: string; canonicalName?: string } {
  const hintLower = courseTitleHint.toLowerCase();
  for (const known of KNOWN_AMRITA_COURSES) {
    if (known.aliases.some((a) => hintLower.includes(a))) {
      return { code: known.code, canonicalName: known.name };
    }
  }

  let cleaned = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  // Handle common OCR expansion like "23BL10112" (9 chars due to 'I' -> 'L1')
  if (/^\d{2}[A-Z0-9]{4}\d{3}$/.test(cleaned)) {
    cleaned = cleaned.replace(/^(\d{2})BL10(\d{3})$/, "$1BIO$2");
  }
  const m = cleaned.match(/^(\d{2})([A-Z0-9]{3})(\d{3})$/);
  if (m) {
    const [, yr, deptRaw, num] = m;
    const dept = deptRaw
      .replace(/0/g, "O")
      .replace(/1/g, "I")
      .replace(/5/g, "S")
      .replace(/8/g, "B");
    const candidate = `${yr}${dept}${num}`;
    const exact = KNOWN_AMRITA_COURSES.find((k) => k.code === candidate);
    return { code: candidate, canonicalName: exact?.name };
  }

  return { code: cleaned || "UNKNOWN" };
}

/**
 * Parses either OCR text from a `students.amrita.edu/client/mark` screenshot
 * OR copy-pasted portal table rows into structured `ParsedPortalRow` items.
 */
export function parseAmritaMarksText(rawText: string): {
  termDetected: string | null;
  rows: ParsedPortalRow[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/[|]/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  let termDetected: string | null = null;
  const rows: ParsedPortalRow[] = [];

  for (const line of lines) {
    if (/academic\s*term/i.test(line)) {
      const tm = line.match(/academic\s*term\s+(.+?)(?:\s+[v∨⌄])?$/i);
      if (tm) termDetected = tm[1].trim();
      continue;
    }
    if (/^course\s*name\s+course\s*code/i.test(line)) continue;

    // Match: <Course Name> <CourseCode-like token> <Obtained> <Max> <Component + Exam>
    // Course code token starts with 2 digits (e.g. 19..29), 2-4 alphanumerics, 3 digits
    const rowMatch = line.match(
      /^(.+?)\s+((?:19|2\d)[A-Za-z0-9]{3,5}\d{2,3})\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(.+)$/,
    );
    if (!rowMatch) continue;

    const [, rawName, rawCode, rawObt, rawMax, tail] = rowMatch;
    const obtained = Number(rawObt);
    const max = Number(rawMax);
    if (!Number.isFinite(obtained) || !Number.isFinite(max) || max <= 0 || obtained > max * 1.05) {
      continue;
    }

    const { code, canonicalName } = normalizeAmritaCourseCode(rawCode, rawName);
    const courseName = canonicalName || rawName.replace(/\s*-\s*/g, " - ").trim();

    let component = "Continuous Assessment";
    let exam = tail.trim();

    if (/^continuous\s+assessment\s+/i.test(tail)) {
      component = "Continuous Assessment";
      exam = tail.replace(/^continuous\s+assessment\s+/i, "").trim();
    } else if (/^mid[- ]?term\b/i.test(tail)) {
      component = "Mid-Term";
      exam = tail.replace(/^mid[- ]?term\s*/i, "").trim() || "Mid-Term";
    } else if (/^end[- ]?(?:term|sem(?:ester)?)\b/i.test(tail)) {
      component = "End-Term";
      exam = tail.replace(/^end[- ]?(?:term|sem(?:ester)?)\s*/i, "").trim() || "End-Term";
    } else if (/^internal/i.test(tail)) {
      component = "Continuous Assessment";
      exam = tail.replace(/^internals?\s*/i, "").trim() || "Internal";
    }

    rows.push({
      courseName,
      courseCode: code,
      obtained: Math.min(obtained, max),
      max,
      component,
      exam: exam || component,
    });
  }

  return { termDetected, rows };
}

/**
 * Merges parsed portal rows into an existing CourseRecord list without duplicating identical exams.
 */
export function mergeParsedRowsIntoCourses(courses: CourseRecord[], rows: ParsedPortalRow[]): CourseRecord[] {
  const next = courses.map((c) => ({ ...c, entries: [...c.entries] }));

  for (const row of rows) {
    let target = next.find((c) => c.code.toUpperCase() === row.courseCode.toUpperCase());
    if (!target) {
      const known = KNOWN_AMRITA_COURSES.find((k) => k.code === row.courseCode);
      target = {
        code: row.courseCode,
        name: known?.name || row.courseName,
        slot: known?.slot || "•",
        credits: known?.credits ?? 3,
        faculty: known?.faculty || "",
        passFail: known?.passFail ?? false,
        includeGpa: known?.includeGpa ?? true,
        attended: 0,
        held: 0,
        weightScheme: known?.defaultScheme ?? "amrita_40_30_30",
        curvePreset: "moderate",
        classMean: 68,
        classSd: 12,
        expectedEndSemPct: 80,
        entries: [],
      };
      next.push(target);
    }

    const existingIdx = target.entries.findIndex(
      (e) =>
        e.exam.toLowerCase() === row.exam.toLowerCase() &&
        e.component.toLowerCase() === row.component.toLowerCase(),
    );

    const newEntry: MarkEntry = {
      id: `${row.courseCode}-${row.exam}-${Math.random().toString(36).slice(2, 7)}`,
      component: row.component,
      exam: row.exam,
      obtained: row.obtained,
      max: row.max,
    };

    if (existingIdx >= 0) {
      target.entries[existingIdx] = { ...target.entries[existingIdx], obtained: row.obtained, max: row.max };
    } else {
      target.entries.push(newEntry);
    }
  }

  return next;
}

/* --------------------- Relative Grading & Standing Math -------------------- */

// Error function approximation (Abramowitz & Stegun 7.1.26) for Gaussian CDF
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const ax = Math.abs(x);
  const t = 1 / (1 + p * ax);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
  return sign * y;
}

export function normalCdf(x: number, mean: number, sd: number): number {
  const safeSd = Math.max(2, sd);
  return 0.5 * (1 + erf((x - mean) / (safeSd * Math.SQRT2)));
}

export function normalPdf(x: number, mean: number, sd: number): number {
  const safeSd = Math.max(2, sd);
  const z = (x - mean) / safeSd;
  return (1 / (safeSd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
}

export type GradeCutoffs = Record<(typeof ORDERED_GRADES)[number], number>;

/**
 * Generates Amrita relative-grading lower-bound cutoffs out of 100 from (mean μ, SD σ).
 * Follows standard Indian engineering relative curve spacing:
 * O: μ + 1.5σ, A+: μ + 1.0σ, A: μ + 0.5σ, B+: μ, B: μ - 0.5σ, C: μ - 1.0σ, P: max(40, μ - 1.5σ)
 */
export function deriveRelativeCutoffs(
  preset: CurvePresetId,
  mean: number,
  sd: number,
  custom?: Partial<GradeCutoffs>,
): GradeCutoffs {
  if (preset === "strict_abs") {
    return { O: 90, "A+": 85, A: 75, "B+": 65, B: 55, C: 48, P: 40, ...custom };
  }

  const p = preset !== "custom" ? RELATIVE_CURVE_PRESETS[preset] : { mean, sd };
  const mu = preset === "custom" ? mean : p.mean;
  const sigma = Math.max(3, preset === "custom" ? sd : p.sd);

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v * 10) / 10));

  const raw: GradeCutoffs = {
    O: clamp(mu + 1.5 * sigma, 80, 95),
    "A+": clamp(mu + 1.0 * sigma, 73, 91),
    A: clamp(mu + 0.5 * sigma, 65, 85),
    "B+": clamp(mu, 56, 79),
    B: clamp(mu - 0.5 * sigma, 49, 72),
    C: clamp(mu - 1.0 * sigma, 44, 64),
    P: clamp(mu - 1.5 * sigma, 40, 54),
  };

  const merged: GradeCutoffs = { ...raw, ...custom };
  // Ensure strict monotonic decrease from O down to P
  for (let i = 1; i < ORDERED_GRADES.length; i++) {
    const prev = ORDERED_GRADES[i - 1];
    const curr = ORDERED_GRADES[i];
    if (merged[curr] >= merged[prev] - 2) {
      merged[curr] = Math.max(35, Math.round((merged[prev] - 3) * 10) / 10);
    }
  }
  return merged;
}

export function gradeForScore(score100: number, cutoffs: GradeCutoffs, passFail = false): {
  grade: LetterGrade;
  points: number;
} {
  if (passFail) {
    const passed = score100 >= cutoffs.P;
    return { grade: passed ? "PASS" : "FAIL", points: passed ? 5 : 0 };
  }
  for (const g of ORDERED_GRADES) {
    if (score100 >= cutoffs[g]) {
      return { grade: g, points: AMRITA_GRADE_POINTS[g] };
    }
  }
  return { grade: "F", points: 0 };
}

export type CourseStanding = {
  hasEntries: boolean;
  rawObtained: number;
  rawMax: number;
  rawPct: number | null;
  caObtained: number;
  caMax: number;
  caPct: number | null;
  midObtained: number;
  midMax: number;
  midPct: number | null;
  endObtained: number;
  endMax: number;
  endPct: number | null;
  completedWeight: number;
  securedWeighted: number;
  currentStandingPct: number | null;
  projectedTotal100: number | null;
  cutoffs: GradeCutoffs;
  effectiveMean: number;
  effectiveSd: number;
  percentile: number | null;
  zScore: number | null;
  predictedGrade: LetterGrade | null;
  predictedPoints: number | null;
  requiredEndSemPctFor: Record<(typeof ORDERED_GRADES)[number], number | null>;
};

export function computeCourseStanding(course: CourseRecord): CourseStanding {
  const schemeKey: WeightSchemeId =
    course.weightScheme ||
    KNOWN_AMRITA_COURSES.find((k) => k.code === course.code)?.defaultScheme ||
    "amrita_40_30_30";
  const scheme = WEIGHT_SCHEMES[schemeKey];

  let caObtained = 0,
    caMax = 0,
    midObtained = 0,
    midMax = 0,
    endObtained = 0,
    endMax = 0;

  for (const e of course.entries) {
    const comp = e.component.toLowerCase();
    const ex = e.exam.toLowerCase();
    if (comp.includes("end") || ex.includes("end-term") || ex.includes("end sem")) {
      endObtained += e.obtained;
      endMax += e.max;
    } else if (comp.includes("mid") || ex.includes("mid-term") || ex.includes("mid term")) {
      midObtained += e.obtained;
      midMax += e.max;
    } else {
      caObtained += e.obtained;
      caMax += e.max;
    }
  }

  const rawObtained = caObtained + midObtained + endObtained;
  const rawMax = caMax + midMax + endMax;
  const hasEntries = rawMax > 0;
  const rawPct = hasEntries ? (rawObtained / rawMax) * 100 : null;

  const caPct = caMax > 0 ? (caObtained / caMax) * 100 : null;
  const midPct = midMax > 0 ? (midObtained / midMax) * 100 : null;
  const endPct = endMax > 0 ? (endObtained / endMax) * 100 : null;

  let securedWeighted = 0;
  let completedWeight = 0;

  if (schemeKey === "ca_only") {
    if (rawPct !== null) {
      securedWeighted = rawPct;
      completedWeight = 100;
    }
  } else {
    if (caPct !== null && scheme.caWeight > 0) {
      securedWeighted += (caPct / 100) * scheme.caWeight;
      completedWeight += scheme.caWeight;
    }
    if (midPct !== null && scheme.midWeight > 0) {
      securedWeighted += (midPct / 100) * scheme.midWeight;
      completedWeight += scheme.midWeight;
    }
    if (endPct !== null && scheme.endWeight > 0) {
      securedWeighted += (endPct / 100) * scheme.endWeight;
      completedWeight += scheme.endWeight;
    }
  }

  const currentStandingPct = completedWeight > 0 ? (securedWeighted / completedWeight) * 100 : null;

  // Project full /100 score using recorded components + expectedEndSemPct (and current standing for any missing internal bucket)
  let projectedTotal100: number | null = null;
  if (hasEntries) {
    if (schemeKey === "ca_only" || completedWeight >= 100) {
      projectedTotal100 = currentStandingPct;
    } else {
      const fallbackInternal = currentStandingPct ?? 75;
      const effCa = caPct ?? fallbackInternal;
      const effMid = midPct ?? fallbackInternal;
      const effEnd = endPct ?? course.expectedEndSemPct;
      projectedTotal100 =
        (effCa / 100) * scheme.caWeight +
        (effMid / 100) * scheme.midWeight +
        (effEnd / 100) * scheme.endWeight;
    }
  }

  const presetMeta =
    course.curvePreset !== "custom" ? RELATIVE_CURVE_PRESETS[course.curvePreset] : null;
  const effectiveMean = presetMeta ? presetMeta.mean : course.classMean;
  const effectiveSd = Math.max(3, presetMeta ? presetMeta.sd : course.classSd);
  const cutoffs = deriveRelativeCutoffs(
    course.curvePreset,
    effectiveMean,
    effectiveSd,
    course.customCutoffs,
  );

  let predictedGrade: LetterGrade | null = null;
  let predictedPoints: number | null = null;
  let percentile: number | null = null;
  let zScore: number | null = null;

  if (course.manualGrade) {
    predictedGrade = course.manualGrade as LetterGrade;
    predictedPoints =
      course.manualGrade === "PASS"
        ? 5
        : course.manualGrade === "FAIL"
          ? 0
          : (AMRITA_GRADE_POINTS[course.manualGrade] ?? 0);
  } else if (projectedTotal100 !== null) {
    const res = gradeForScore(projectedTotal100, cutoffs, course.passFail);
    predictedGrade = res.grade;
    predictedPoints = res.points;
    zScore = (projectedTotal100 - effectiveMean) / effectiveSd;
    percentile = normalCdf(projectedTotal100, effectiveMean, effectiveSd) * 100;
  }

  // Required End-Sem % to hit each letter grade (given current CA + Mid)
  const requiredEndSemPctFor = {} as Record<(typeof ORDERED_GRADES)[number], number | null>;
  const nonEndSecured =
    ((caPct ?? currentStandingPct ?? 0) / 100) * scheme.caWeight +
    ((midPct ?? currentStandingPct ?? 0) / 100) * scheme.midWeight;

  for (const g of ORDERED_GRADES) {
    if (!hasEntries || scheme.endWeight <= 0 || endPct !== null) {
      requiredEndSemPctFor[g] = null;
    } else {
      const needed = ((cutoffs[g] - nonEndSecured) / scheme.endWeight) * 100;
      requiredEndSemPctFor[g] = Math.round(needed * 10) / 10;
    }
  }

  return {
    hasEntries,
    rawObtained,
    rawMax,
    rawPct,
    caObtained,
    caMax,
    caPct,
    midObtained,
    midMax,
    midPct,
    endObtained,
    endMax,
    endPct,
    completedWeight,
    securedWeighted,
    currentStandingPct,
    projectedTotal100,
    cutoffs,
    effectiveMean,
    effectiveSd,
    percentile,
    zScore,
    predictedGrade,
    predictedPoints,
    requiredEndSemPctFor,
  };
}

export function computeSemesterSgpa(courses: CourseRecord[]): {
  sgpa: number | null;
  gradedCredits: number;
  totalGpaCredits: number;
  qualityPoints: number;
  evaluatedCourses: number;
} {
  let gradedCredits = 0;
  let totalGpaCredits = 0;
  let qualityPoints = 0;
  let evaluatedCourses = 0;

  for (const c of courses) {
    if (!c.includeGpa || c.passFail) continue;
    totalGpaCredits += c.credits;
    const st = computeCourseStanding(c);
    if (st.predictedPoints !== null) {
      gradedCredits += c.credits;
      qualityPoints += c.credits * st.predictedPoints;
      evaluatedCourses++;
    }
  }

  return {
    sgpa: gradedCredits > 0 ? qualityPoints / gradedCredits : null,
    gradedCredits,
    totalGpaCredits,
    qualityPoints,
    evaluatedCourses,
  };
}

export function computeAttendanceAdvice(attended: number, held: number, minPct = 75) {
  if (held <= 0 || attended < 0 || attended > held) {
    return { pct: null as number | null, canMiss: 0, mustAttend: 0 };
  }
  const pct = (attended / held) * 100;
  const r = minPct / 100;
  if (pct >= minPct) {
    const canMiss = Math.max(0, Math.floor(attended / r - held + 1e-9));
    return { pct, canMiss, mustAttend: 0 };
  }
  const mustAttend = r >= 1 ? Infinity : Math.max(0, Math.ceil((r * held - attended) / (1 - r) - 1e-9));
  return { pct, canMiss: 0, mustAttend };
}
