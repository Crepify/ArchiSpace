export type ManPage = {
  topic: string;
  name: string;
  synopsis: string;
  architecture: string;
  invariants: string[];
  repo: string;
};

export const ARCHIVE_MAN_PAGES: Record<string, ManPage> = {
  civiceye: {
    topic: "CIVICEYE(1)",
    name: "civiceye — Civic hazard triage with 12.5MB INT8 ONNX YOLO & Supabase RLS",
    synopsis: "VITE_ONDEVICE_YOLO_URL=cdn.jsdelivr.net/gh/Crepify/CivicEyeModel@v1.1.0/models/civiceye-int8.onnx",
    architecture:
      "React 18 + TypeScript + Supabase (Postgres/Auth/Storage/RLS) + on-device onnxruntime-web WASM [1,3,640,640]->[1,15,8400] across 11 civic hazard classes.",
    invariants: [
      "confirms >= 3 => verified = true, status = 'verified' (unlocks direct municipal dispatch)",
      "@*.amrita.edu email domain auto-enables 'Amrita Eye' campus-scoped reporting",
      "Static INT8 QDQ quantization cuts FP16 25.1MB -> 12.5MB (<0.8% drift) to pass jsDelivr 20MB cap",
    ],
    repo: "https://github.com/Crepify/civiceye",
  },
  abmil: {
    topic: "PROSTATE-MIL(1)",
    name: "prostate-mil-project — Weakly Supervised MIL for ISUP Prostate Cancer Grading",
    synopsis: "python3 src/train.py --model abmil --gated --max_patches 4096 --lr 2e-4",
    architecture:
      "256x256 tissue tiling -> frozen 1024-d ResNet50 bag embeddings -> Gated Attention (embed=512, attn=256) / CLAM-SB instance clustering -> ISUP 0..5.",
    invariants: [
      "PANDA 420-slide stratified split: n_train=300, n_val=60, n_test=60",
      "3-Seed ABMIL Test QWK = 0.7281 ± 0.0132 (seed0=0.7137, seed1=0.7308, seed2=0.7397)",
      "Zero pixel-level tumor masks required during training — attention heatmaps emerge from slide labels",
    ],
    repo: "https://github.com/Crepify/prostate-mil-project",
  },
  metrik: {
    topic: "METRIK(1)",
    name: "metrik — SIH26036 Legal Metrology Verification & FastAPI Scaleplate OCR",
    synopsis: "GET /health (pre-warm) && POST /ocr (multipart <=1200px JPEG 0.85)",
    architecture:
      "Lifecycle portal (Application -> LMO/GATC Scheduling -> Mobile Field Verification -> QR Certificate) + FastAPI OCR microservice + client WASM fallback.",
    invariants: [
      "Asynchronous /health ping on mount eliminates 30-50s Render container cold-start stalls",
      "Client canvas resizes 12MP field captures to <=1200px before upload",
      "SHA256SUMS.txt verifies artifact & QR certificate integrity",
    ],
    repo: "https://github.com/Crepify/metrik",
  },
  agripulse: {
    topic: "AGRIPULSE(1)",
    name: "agripulse-ai — Offline-First WebGPU Smallholder Copilot & Bottle-Cap Math",
    synopsis: "Leaf Scan -> YOLO26 WebGPU -> 15mL Bottle-Cap Dosage -> APMC Mandi Shield",
    architecture:
      "Offline PWA shortlisted for NexHack 2.0 (IITM Delhi) translating academic kg/ha metrics into 15-liter knapsack bottle-cap counts with vernacular TTS.",
    invariants: [
      "1 standard agrochemical cap ~= 15 mL across 15L knapsack sprayers",
      "72-hour pre-symptom relative-humidity warning window before visible yellow rot",
      "Real-time APMC wholesale rate comparison against middleman underpricing",
    ],
    repo: "https://github.com/Crepify/AgripulseAI",
  },
  shopongo: {
    topic: "SHOPONGO(1)",
    name: "shopongo — Deterministic Multi-Sensor Scan-and-Go Reconciliation Engine",
    synopsis: "Mobile Declarations ⊕ Simulated CV Tracks ⊕ Shelf Load-Cells -> Typed Audit Outcome",
    architecture:
      "TypeScript event-sourcing & sensor-fusion simulator testing 13 retail edge cases (Pick Without Scan, Delayed Out-of-Order Events, Camera Occlusion, Sensor Failure).",
    invariants: [
      "Keeps mobile, vision, and load-cell streams strictly separate until deterministic fusion",
      "Zero facial recognition; explicit uncertainty states (CAMERA_UNCERTAIN, SENSOR_UNAVAILABLE)",
      "Replay test suite enforces deterministic <item status> -> <overall status> transitions",
    ],
    repo: "https://github.com/Crepify/ShopOnGo",
  },
  rls: {
    topic: "ARCHISPACE-RLS(7)",
    name: "is_archispace_owner — Sole-Owner PostgreSQL Security & Auth Trigger Architecture",
    synopsis: "select public.is_archispace_owner(); -- checks verified architrenjeev@gmail.com",
    architecture:
      "Database-enforced BEFORE INSERT trigger on auth.users + RLS policies across workspace, CMS, shares, crowd_marks, collab_invites, guestbook, and study_sessions.",
    invariants: [
      "Unauthorised signups raise SQL exception inside auth.users BEFORE INSERT trigger",
      "Public write paths (crowd marks, collab invites, guestbook) execute strictly through validated SECURITY DEFINER RPCs",
      "Private academic & workspace rows reject anon and non-owner JWTs with SQLSTATE 42501",
    ],
    repo: "https://github.com/Crepify/ArchiSpace",
  },
};

export function answerArchiveQuery(question: string): string[] {
  const q = question.toLowerCase();

  if (q.includes("quant") || q.includes("onnx") || q.includes("civiceye") || q.includes("yolo")) {
    return [
      "[A.R.C.H.I.V.E · CivicEye & Edge CV]",
      "• Model: Crepify/CivicEyeModel@v1.1.0 (`civiceye-int8.onnx`, 12.5 MB static INT8 QDQ, down from 25.1 MB FP16).",
      "• Why: Beats jsDelivr's 20 MB CDN file limit with ~0.8% output drift so browsers run WASM inference with $0 GPU server cost.",
      "• Tensor: [1, 3, 640, 640] -> [1, 15, 8400] across 11 classes; 3 citizen confirms auto-verify reports (`confirms >= 3`).",
    ];
  }

  if (q.includes("mil") || q.includes("prostate") || q.includes("pytorch") || q.includes("qwk") || q.includes("clam")) {
    return [
      "[A.R.C.H.I.V.E · PyTorch Weakly Supervised MIL]",
      "• Repo: Crepify/prostate-mil-project — trained on 420 PANDA biopsies (300 train / 60 val / 60 test).",
      "• Pipeline: 256×256 tissue patches (up to 4,096/slide) -> 1024-d ResNet50 -> Gated ABMIL (`tanh(Vh) ⊙ sigm(Uh)`) & CLAM-SB.",
      "• Result: 3-seed Test Quadratic Weighted Kappa = 0.7281 ± 0.0132 (best seed2 = 0.7397 at epoch 41).",
    ];
  }

  if (q.includes("shop") || q.includes("fusion") || q.includes("sensor") || q.includes("retail")) {
    return [
      "[A.R.C.H.I.V.E · ShopOnGo Multi-Sensor Fusion]",
      "• Repo: Crepify/ShopOnGo — TypeScript deterministic reconciliation engine across 13 edge-case scenarios.",
      "• Streams: Mobile scan declarations + simulated CV tracks + shelf load-cell weight deltas -> auditable item & session verdict.",
    ];
  }

  if (q.includes("agri") || q.includes("farmer") || q.includes("bottle") || q.includes("nexhack") || q.includes("delhi")) {
    return [
      "[A.R.C.H.I.V.E · AgriPulse AI (NexHack 2.0 · IITM Delhi)]",
      "• Shortlisted national hackathon project built with crew '404 Error Found' — travelled to IITM Delhi.",
      "• Converts academic kg/ha agrochemical rates into practical 15mL bottle-cap counts per 15L knapsack + APMC Mandi fair-price checks.",
    ];
  }

  if (q.includes("metrik") || q.includes("sih") || q.includes("ocr") || q.includes("cold start")) {
    return [
      "[A.R.C.H.I.V.E · MetrikAI (SIH26036 Legal Metrology)]",
      "• Solves 30-50s Render container cold starts via async GET /health pre-warm + client <=1200px JPEG downscaling before POST /ocr.",
      "• Covers full LMO/GATC inspection scheduling, QR digital certificates, and SHA256SUMS verification.",
    ];
  }

  if (q.includes("rls") || q.includes("supabase") || q.includes("security") || q.includes("auth") || q.includes("backend")) {
    return [
      "[A.R.C.H.I.V.E · Backend & Supabase Security]",
      "• Enforces sole-owner access (`architrenjeev@gmail.com`) via PostgreSQL `auth.users` BEFORE INSERT trigger + `public.is_archispace_owner()`.",
      "• Public anonymous inputs (Section-G crowd pool, 404 collab pitches, builder guestbook) pass strictly through validated SECURITY DEFINER RPCs.",
    ];
  }

  if (q.includes("amrita") || q.includes("college") || q.includes("degree") || q.includes("student") || q.includes("who")) {
    return [
      "[A.R.C.H.I.V.E · Archit Renjeev Profile]",
      "• B.Tech AI & Data Science undergraduate at Amrita Vishwa Vidyapeetham, Bengaluru (Section G, 2026–2030).",
      "• Backend-focused builder & co-founder of student startup crew '404 Error Found'. Contact: architrenjeev@gmail.com | GitHub: @Crepify.",
    ];
  }

  return [
    "[A.R.C.H.I.V.E · Knowledge Index]",
    "Ask about any of Archit's systems or run `man <topic>`:",
    "  • `ask how does civiceye int8 quantization work?`   | `man civiceye`",
    "  • `ask what qwk did prostate mil achieve?`          | `man abmil`",
    "  • `ask how does shopongo fuse sensor events?`       | `man shopongo`",
    "  • `ask how does metrik avoid render cold starts?`   | `man metrik`",
    "  • `ask how is supabase rls locked down?`            | `man rls`",
  ];
}
