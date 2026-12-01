export type PipelineNode = {
  stage: string;
  title: string;
  tech: string;
  detail: string;
};

export type ProjectArchitecture = {
  projectId: string;
  projectTitle: string;
  repoUrl: string;
  pingUrl: string | null;
  pingLabel: string;
  summary: string;
  stackBadges: string[];
  nodes: PipelineNode[];
  schemaTitle: string;
  schemaCode: string;
  engineeringNote: string;
};

export const PROJECT_ARCHITECTURES: Record<string, ProjectArchitecture> = {
  civiceye: {
    projectId: "civiceye",
    projectTitle: "CivicEye / Amrita Eye",
    repoUrl: "https://github.com/Crepify/civiceye",
    pingUrl: "https://civiceye.co.in",
    pingLabel: "civiceye.co.in (Live Edge)",
    summary:
      "Service-oriented civic & campus reporting engine with CivicLENS vision triage, QR phone-to-desktop photo sync, community consensus verification, and automatic @*.amrita.edu campus scoping.",
    stackBadges: [
      "React 18 + TypeScript",
      "Supabase Auth + Postgres RLS",
      "CivicLENS AI (Roboflow / YOLO-World)",
      "Google Maps + SVG Vector Fallback",
      "Vercel Serverless",
    ],
    nodes: [
      {
        stage: "01 · INGRESS",
        title: "Desktop / QR Mobile Camera Sync",
        tech: "React Router · QR Session Channel",
        detail:
          "Users capture civic or campus issues directly or scan a desktop QR code to snap a photo on their phone and stream it back to the active form.",
      },
      {
        stage: "02 · VISION AI",
        title: "CivicLENS AI Triage",
        tech: "Roboflow Inference + On-Device YOLO-World",
        detail:
          "Detects issue category (pothole, garbage, broken streetlight, water leak), bounding boxes, blur quality warning, and severity score before submission.",
      },
      {
        stage: "03 · DOMAIN & RLS",
        title: "Consensus Verification & Campus Scope",
        tech: "reportService · Supabase Postgres + RLS",
        detail:
          "Community upvotes/confirms mutate state through reportService. Reaching confirms >= 3 automatically promotes status to 'verified'; @*.amrita.edu accounts unlock Amrita Eye campus routing.",
      },
      {
        stage: "04 · ESCALATION",
        title: "Authorities Dashboard & Dispatch",
        tech: "SMTP / Zoho Mail · Ward PDF/CSV Export",
        detail:
          "Aggregates ward/campus hotspots, severity heatmaps, flagged-post moderation, and one-click authority escalation via email/WhatsApp/SMS.",
      },
    ],
    schemaTitle: "Consensus Auto-Verification & Campus Scope Rule",
    schemaCode: `// Crepify/civiceye — Domain invariant & campus scope
interface Report {
  id: string;
  coordinates: { lat: number; lng: number };
  category: CategoryId;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'verified' | 'in-progress' | 'resolved' | 'rejected';
  confirms: number;
  verified: boolean;
  scope: 'city' | 'amrita_campus'; // auto-scoped on @*.amrita.edu login
}

// Deterministic community promotion rule in reportService.confirm():
if (report.confirms >= 3 && report.status === 'pending') {
  report.verified = true;
  report.status = 'verified';
}`,
    engineeringNote:
      "Pages never mutate storage directly — every read/write passes through reportService + ReportsContext, paired with a built-in SVG vector map engine so the app stays 100% usable even without a Google Maps key.",
  },

  archispace: {
    projectId: "archispace",
    projectTitle: "ArchiSpace v2",
    repoUrl: "https://github.com/Crepify/ArchiSpace",
    pingUrl: "/api/github-pulse",
    pingLabel: "/api/github-pulse (Next.js Node Runtime)",
    summary:
      "Full-stack personal operating space combining a procedural Three.js workbench, server-side Amrita portal screenshot OCR, Gaussian relative-grading engine, and a sole-owner Supabase management system.",
    stackBadges: [
      "Next.js 14 App Router",
      "React Three Fiber / Three.js",
      "Sharp + Offline Tesseract OCR",
      "Supabase Postgres RLS + Storage",
      "SHA-256 Capability Shares",
    ],
    nodes: [
      {
        stage: "01 · 3D & CLIENT",
        title: "Procedural 3D Desk & Global Command Bus",
        tech: "Three.js · Canvas2D HUDs · Web Audio SFX",
        detail:
          "Models every prop procedurally (Windows 11 Omen 16, Nothing Phone Glyph, zero-clip Nothing Ear, switchable STL 3D printer) with live CanvasTexture displays.",
      },
      {
        stage: "02 · NODE OCR API",
        title: "Screenshot Upscaling & Portal Parser",
        tech: "POST /api/ocr-marks · sharp + tesseract.js",
        detail:
          "Upscales students.amrita.edu screenshots to 2800px grayscale, sharpens glyph edges, runs offline English traineddata, and normalizes OCR quirks (23Bl10112 → 23BIO112).",
      },
      {
        stage: "03 · AUTH & RLS",
        title: "Triple-Locked Sole Owner Security",
        tech: "auth.users Trigger + is_archispace_owner()",
        detail:
          "Blocks non-owner signups at Postgres insert time, gates private workspace writes behind verified email RLS, and hashes read-only /share#TOKEN links with SHA-256.",
      },
      {
        stage: "04 · CROWD RPC",
        title: "Anonymous Section-G Bell Curve Pool",
        tech: "SECURITY DEFINER RPCs (avg / stddev_samp)",
        detail:
          "Aggregates opt-in course scores keyed by local SHA-256 fingerprints so students get live Section-G μ & σ without exposing individual rows or roll numbers.",
      },
    ],
    schemaTitle: "Postgres Sole-Owner Auth Trigger & Crowd Aggregation",
    schemaCode: `-- Crepify/ArchiSpace — Enforced on auth.users & RLS
create trigger trg_enforce_sole_archispace_owner
before insert on auth.users
for each row execute function public.enforce_sole_archispace_owner();

-- Anonymous crowd curve aggregation (raw rows never exposed to anon):
select
  course_code,
  count(*)::int as sample_count,
  round(avg(projected_total)::numeric, 1) as class_mean,
  round(greatest(5.0, coalesce(stddev_samp(projected_total), 11.5))::numeric, 1) as class_sd
from public.archispace_crowd_marks
where term = '2026-27 Odd Sem'
group by course_code;`,
    engineeringNote:
      "Using local @tesseract.js-data/eng + /tmp worker cache makes /api/ocr-marks completely independent of external CDNs and safe on read-only serverless filesystems.",
  },

  metrik: {
    projectId: "metrik",
    projectTitle: "MetrikAI (SIH26036 · DoCA)",
    repoUrl: "https://github.com/Crepify/metrik",
    pingUrl: "https://metrik-steel.vercel.app",
    pingLabel: "metrik-steel.vercel.app (Prototype Frontend)",
    summary:
      "Smart India Hackathon 2026 platform (Ministry of Consumer Affairs · DoCA) digitising Legal Metrology instrument verification, serial-plate OCR, field inspection, and QR digital certificates.",
    stackBadges: [
      "FastAPI Python OCR Backend",
      "Client Image Compression Guard",
      "Tesseract Smart Fallback",
      "QR Phone-to-PC Evidence Sync",
      "SHA-256 Certificate Verification",
    ],
    nodes: [
      {
        stage: "01 · EVIDENCE CAPTURE",
        title: "Smart Resize & Render Cold-Start Guard",
        tech: "Canvas ≤1200px JPEG (0.85) · /health Pre-Warm",
        detail:
          "Pre-warms the Render FastAPI instance via /health and compresses large PNG/camera photos to ≤1200px JPEG while preserving original local evidence.",
      },
      {
        stage: "02 · SERIAL PLATE OCR",
        title: "FastAPI /ocr + Browser Fallback",
        tech: "metrix-1z5z.onrender.com/ocr + Tesseract.js",
        detail:
          "Extracts capacity/range, manufacturer, model, and serial number with word bounding boxes, automatically falling back to in-browser OCR if offline.",
      },
      {
        stage: "03 · LMO QUEUE",
        title: "Expiry-Prioritised Officer Allocation",
        tech: "Priority Scheduling · LMO / GATC Dispatch",
        detail:
          "Ranks expired and near-expiry weighing instruments first, assigns Legal Metrology Officers (LMOs) or GATCs, and logs standard vs. observed test deltas.",
      },
      {
        stage: "04 · CERTIFICATION",
        title: "QR Digital Certificate & Lifecycle Alerts",
        tech: "verify.html · Tamper-Evident Checksums",
        detail:
          "Issues QR-verifiable digital certificates while keeping statutory sign-off strictly with authorised Legal Metrology Officers.",
      },
    ],
    schemaTitle: "Legal Metrology Verification Lifecycle & Upload Guard",
    schemaCode: `// Crepify/metrik — SIH26036 DoCA Instrument Lifecycle
Application (Owner + Serial Plate Photo)
  -> Pre-warm GET https://metrix-1z5z.onrender.com/health
  -> Resize >300KB / PNG to max 1200px @ JPEG q=0.85 -> POST /ocr
  -> Priority Queue (Expired & Expiring <30d ranked first)
  -> LMO / GATC Field Observation (Standard vs Observed Error)
  -> QR Digital Certificate + Next Due-Date Lifecycle Alert`,
    engineeringNote:
      "Designed around real government field constraints: 120s cold-start tolerance, client-side payload bounding so mobile cellular uploads don't time out, and statutory human-in-the-loop approval.",
  },

  agripulse: {
    projectId: "agripulse",
    projectTitle: "AgriPulse (NexHack 2.0 · IITM Delhi)",
    repoUrl: "https://github.com/Crepify",
    pingUrl: null,
    pingLabel: "Archived Hackathon Prototype (Post-Mortem)",
    summary:
      "Our 404 Error Found agritech build for NexHack 2.0 at IITM New Delhi — combining crop leaf disease scanning with a direct farmer marketplace, and the candid architectural post-mortem that shaped how we engineer today.",
    stackBadges: [
      "Mobile-First Agritech UI",
      "Leaf Vision Triage",
      "Central Crop Marketplace",
      "Architecture Post-Mortem",
    ],
    nodes: [
      {
        stage: "01 · FIELD INPUT",
        title: "Crop Leaf Scan & Mandi Listing",
        tech: "Mobile Camera Capture · Multilingual Flow",
        detail:
          "Built so farmers could photograph diseased leaves for quick triage and list harvest lots in one unified mobile interface.",
      },
      {
        stage: "02 · MARKETPLACE",
        title: "Direct Buyer-Farmer Discovery",
        tech: "Central Listing Feed · Price Transparency",
        detail:
          "Aimed to reduce middleman friction by pairing crop health context with direct marketplace listings.",
      },
      {
        stage: "03 · BOTTLENECK",
        title: "Where Monolithic Scope Broke Down",
        tech: "Trust, Payment Escrow & Logistics Edge Cases",
        detail:
          "At IITM Delhi, judges & mentors rightly probed rural trust, payment defaults, grading disputes, and offline connectivity loopholes we hadn't isolated.",
      },
      {
        stage: "04 · V2 BLUEPRINT",
        title: "Architectural Lesson Applied Since",
        tech: "Strict Bounded Contexts & User Research First",
        detail:
          "Taught us to decouple offline-capable AI diagnostics from high-trust financial marketplaces — directly inspiring CivicEye's clean service-layer & 3-confirm verification model.",
      },
    ],
    schemaTitle: "Post-Mortem: Monolithic v1 vs. Bounded-Context v2",
    schemaCode: `// Why AgriPulse v1 fell short at elimination — and what it taught us:
v1_Attempt = {
  scope: ["Leaf_AI_Scan", "Open_Crop_Marketplace", "Advisory_Feed"],
  gap:   "Unresolved buyer-seller escrow, quality dispute & rural trust model"
};

// Engineering rule adopted across 404 Error Found afterwards:
Rule_01: "Validate real-world user trust & failure modes BEFORE writing code."
Rule_02: "Ship one narrow, tamper-resistant workflow (like CivicEye's 3-confirm verification)."`,
    engineeringNote:
      "Keeping AgriPulse's honest post-mortem on this desk is intentional: understanding why an architecture fails in the real world is half of backend engineering.",
  },
};
