"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  GitMerge,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

type EventSource = "MOBILE" | "VISION_SIMULATOR" | "SHELF_SIMULATOR" | "SYSTEM";

type FusionEvent = {
  tMs: number;
  source: EventSource;
  type: string;
  detail: string;
  confidence?: number;
};

type ShopScenario = {
  id: string;
  name: string;
  category: "NORMAL" | "DISCREPANCY" | "EDGE_CASE" | "FAILURE";
  sku: string;
  weightGrams: number;
  mobileScanned: number;
  visionObserved: number;
  shelfDeltaGrams: number;
  itemStatus: string;
  overallStatus: string;
  verdictTone: "ok" | "warn" | "hold";
  events: FusionEvent[];
};

const SHOPONGO_SCENARIOS: ShopScenario[] = [
  {
    id: "normal-purchase",
    name: "01 · Normal Purchase",
    category: "NORMAL",
    sku: "SKU-402 · Cold Brew 250mL",
    weightGrams: 265,
    mobileScanned: 1,
    visionObserved: 1,
    shelfDeltaGrams: -264,
    itemStatus: "ITEM_CONFIRMED",
    overallStatus: "PAYMENT_APPROVED",
    verdictTone: "ok",
    events: [
      { tMs: 120, source: "VISION_SIMULATOR", type: "CUSTOMER_APPROACHED_SHELF", detail: "Aisle-02 Zone B track #14", confidence: 0.96 },
      { tMs: 640, source: "VISION_SIMULATOR", type: "CAMERA_PICK_DETECTED", detail: "Hand-to-item grasp on SKU-402", confidence: 0.93 },
      { tMs: 710, source: "SHELF_SIMULATOR", type: "SHELF_WEIGHT_DECREASED", detail: "Δ = -264g (expected 265g ± 5g)" },
      { tMs: 1850, source: "MOBILE", type: "ITEM_SCANNED", detail: "QR/EAN declaration SKU-402 × 1" },
      { tMs: 3200, source: "SYSTEM", type: "RECONCILIATION_STARTED", detail: "All 3 independent streams agree -> CONFIRMED" },
    ],
  },
  {
    id: "pick-without-scan",
    name: "02 · Pick Without Scan",
    category: "DISCREPANCY",
    sku: "SKU-118 · Protein Bar Pack",
    weightGrams: 180,
    mobileScanned: 0,
    visionObserved: 1,
    shelfDeltaGrams: -181,
    itemStatus: "ITEM_UNVERIFIED",
    overallStatus: "PAYMENT_HELD",
    verdictTone: "hold",
    events: [
      { tMs: 210, source: "VISION_SIMULATOR", type: "CAMERA_PICK_DETECTED", detail: "Pick observed on Shelf-01", confidence: 0.91 },
      { tMs: 280, source: "SHELF_SIMULATOR", type: "SHELF_WEIGHT_DECREASED", detail: "Δ = -181g matches SKU-118" },
      { tMs: 2400, source: "VISION_SIMULATOR", type: "ITEM_MOVED_TO_BAG", detail: "Item placed in tote without mobile scan", confidence: 0.89 },
      { tMs: 4100, source: "MOBILE", type: "EXIT_ATTEMPTED", detail: "Cart declared 0 items at exit gate" },
      { tMs: 4150, source: "SYSTEM", type: "EXCEPTION_CREATED", detail: "Physical + CV pick without mobile declaration -> UNVERIFIED" },
    ],
  },
  {
    id: "delayed-out-of-order",
    name: "12 · Delayed / Out-of-Order Events",
    category: "EDGE_CASE",
    sku: "SKU-709 · Filter Coffee 500g",
    weightGrams: 510,
    mobileScanned: 1,
    visionObserved: 1,
    shelfDeltaGrams: -508,
    itemStatus: "ITEM_PROVISIONAL -> ITEM_CONFIRMED",
    overallStatus: "PAYMENT_APPROVED",
    verdictTone: "ok",
    events: [
      { tMs: 300, source: "MOBILE", type: "ITEM_SCANNED", detail: "Customer scanned barcode before lifting packet" },
      { tMs: 340, source: "SYSTEM", type: "EVENT_BUFFERING", detail: "Watermark window opened (awaiting physical/CV evidence)" },
      { tMs: 1920, source: "SHELF_SIMULATOR", type: "SHELF_WEIGHT_DECREASED", detail: "Δ = -508g arrived +1.62s after scan" },
      { tMs: 2390, source: "VISION_SIMULATOR", type: "CAMERA_PICK_DETECTED", detail: "Delayed CV packet arrived out-of-order", confidence: 0.88 },
      { tMs: 2500, source: "SYSTEM", type: "ITEM_CONFIRMED", detail: "Causal window reconciled out-of-order stream cleanly" },
    ],
  },
  {
    id: "camera-occlusion",
    name: "10 · Camera Occlusion",
    category: "FAILURE",
    sku: "SKU-305 · Oat Milk 1L",
    weightGrams: 1035,
    mobileScanned: 1,
    visionObserved: 0,
    shelfDeltaGrams: -1032,
    itemStatus: "CAMERA_UNCERTAIN",
    overallStatus: "PROVISIONAL_PASS",
    verdictTone: "warn",
    events: [
      { tMs: 400, source: "VISION_SIMULATOR", type: "CAMERA_UNCERTAIN", detail: "Aisle-03 overhead view occluded by second shopper", confidence: 0.28 },
      { tMs: 520, source: "SHELF_SIMULATOR", type: "SHELF_WEIGHT_DECREASED", detail: "Δ = -1032g matches SKU-305 (1035g)" },
      { tMs: 1480, source: "MOBILE", type: "ITEM_SCANNED", detail: "Mobile declaration SKU-305 × 1" },
      { tMs: 2800, source: "SYSTEM", type: "RECONCILIATION_STARTED", detail: "Mobile + Load-Cell match; explicit CAMERA_UNCERTAIN logged (no false accusation)" },
    ],
  },
  {
    id: "product-swap",
    name: "05 · Product Swap Mismatch",
    category: "DISCREPANCY",
    sku: "Scanned SKU-101 (₹60) vs Picked SKU-880 (₹480)",
    weightGrams: 420,
    mobileScanned: 1,
    visionObserved: 1,
    shelfDeltaGrams: -418,
    itemStatus: "SKU_MISMATCH",
    overallStatus: "PAYMENT_HELD",
    verdictTone: "hold",
    events: [
      { tMs: 510, source: "SHELF_SIMULATOR", type: "SHELF_WEIGHT_DECREASED", detail: "Shelf-04 premium bay Δ = -418g (SKU-880)" },
      { tMs: 590, source: "VISION_SIMULATOR", type: "CAMERA_PICK_DETECTED", detail: "Visual embedding matched SKU-880", confidence: 0.92 },
      { tMs: 1700, source: "MOBILE", type: "ITEM_SCANNED", detail: "Mobile submitted SKU-101 (expected 95g)" },
      { tMs: 1760, source: "SYSTEM", type: "SKU_MISMATCH", detail: "323g mass delta + shelf bay mismatch -> neutral audit prompt" },
    ],
  },
];

type RlsRole = "anon" | "random_auth" | "sole_owner";
type RlsTarget =
  | "archispace_workspace"
  | "archispace_site_content"
  | "archispace_collab_invites"
  | "submit_collab_invite_rpc"
  | "sign_guestbook_rpc";
type RlsOp = "SELECT" | "WRITE (INSERT/UPDATE/DELETE)" | "EXECUTE RPC";

function evaluateRls(role: RlsRole, target: RlsTarget, op: RlsOp) {
  const isOwner = role === "sole_owner";

  if (target.endsWith("_rpc")) {
    if (op !== "EXECUTE RPC") {
      return {
        allowed: false,
        code: "42809 · WRONG_OBJECT_TYPE",
        predicate: "RPC functions must be invoked via POST /rest/v1/rpc/<fn_name>",
        explanation: "Direct table DML does not apply to SECURITY DEFINER stored procedures.",
      };
    }
    return {
      allowed: true,
      code: "200 OK · SECURITY DEFINER",
      predicate: "GRANT EXECUTE ON FUNCTION TO anon, authenticated (strict length & domain CHECKs inside PL/pgSQL)",
      explanation:
        "Anonymous visitors can submit a collaboration pitch or guestbook signature ONLY through this validated function — they still cannot SELECT or dump private rows.",
    };
  }

  if (op === "EXECUTE RPC") {
    return {
      allowed: false,
      code: "42883 · UNDEFINED_FUNCTION",
      predicate: "Target is a RLS-protected PostgreSQL table, not an RPC routine.",
      explanation: "Switch operation to SELECT or WRITE to test Row-Level Security policies on this table.",
    };
  }

  if (target === "archispace_workspace") {
    return isOwner
      ? {
          allowed: true,
          code: "200 OK · RLS PASS",
          predicate: "USING (public.is_archispace_owner()) -> email = 'architrenjeev@gmail.com' AND email_confirmed_at IS NOT NULL",
          explanation: "Verified sole-owner JWT unlocked private Amrita marks, attendance & personal notes.",
        }
      : {
          allowed: false,
          code: "42501 · INSUFFICIENT_PRIVILEGE",
          predicate: "REVOKE ALL FROM anon; USING (public.is_archispace_owner()) => FALSE",
          explanation:
            role === "anon"
              ? "Table privileges are completely revoked from `anon` at the PostgreSQL GRANT layer."
              : "Even a valid authenticated JWT for another email fails `public.is_archispace_owner()` (plus `auth.users` BEFORE INSERT trigger blocks non-owner signups).",
        };
  }

  if (target === "archispace_site_content") {
    if (op === "SELECT") {
      return {
        allowed: true,
        code: "200 OK · PUBLIC READ POLICY",
        predicate: 'CREATE POLICY "Public reads live content" FOR SELECT TO anon, authenticated USING (true)',
        explanation: "Portfolio profile, projects & earned certificates are publicly readable for instant rendering.",
      };
    }
    return isOwner
      ? {
          allowed: true,
          code: "200 OK · OWNER CMS WRITE",
          predicate: "WITH CHECK (public.is_archispace_owner()) => TRUE",
          explanation: "Owner CMS update persisted to `archispace_site_content` (`id = 'live'`).",
        }
      : {
          allowed: false,
          code: "42501 · RLS VIOLATION",
          predicate: "WITH CHECK (public.is_archispace_owner()) => FALSE",
          explanation: "Non-owner tokens cannot mutate live portfolio content or certificates.",
        };
  }

  // archispace_collab_invites
  return isOwner
    ? {
        allowed: true,
        code: "200 OK · PRIVATE INBOX UNLOCKED",
        predicate: "USING (public.is_archispace_owner()) => TRUE",
        explanation: "Sole owner can read, mark reviewed, or delete incoming 404 Error Found pitches.",
      }
    : {
        allowed: false,
        code: "42501 · INBOX SEALED",
        predicate: "REVOKE ALL FROM anon; USING (public.is_archispace_owner()) => FALSE",
        explanation: "Visitors submit via `submit_collab_invite()` RPC, keeping contact details completely private.",
      };
}

export default function SystemsWorkbench() {
  const [tab, setTab] = useState<"shopongo" | "rls">("shopongo");
  const [scenIdx, setScenIdx] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(5);

  const [role, setRole] = useState<RlsRole>("anon");
  const [target, setTarget] = useState<RlsTarget>("archispace_workspace");
  const [op, setOp] = useState<RlsOp>("SELECT");

  const scenario = SHOPONGO_SCENARIOS[scenIdx];
  const rlsResult = evaluateRls(role, target, op);

  const replayScenario = (idx: number) => {
    setScenIdx(idx);
    setVisibleSteps(1);
    const total = SHOPONGO_SCENARIOS[idx].events.length;
    for (let step = 2; step <= total; step++) {
      setTimeout(() => setVisibleSteps(step), (step - 1) * 260);
    }
  };

  return (
    <section id="systems" className="relative mx-auto max-w-6xl scroll-mt-28 px-5 py-24">
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-accent">
            SYSTEMS &amp; SECURITY WORKBENCH
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Deterministic event fusion &amp; zero-trust Postgres RLS.
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mist">
            Step through multi-sensor retail edge cases from <code className="font-mono text-xs text-accent">Crepify/ShopOnGo</code>, or test how PostgreSQL Row-Level Security evaluates every role on this site.
          </p>
        </div>

        <div className="flex rounded-full border border-white/12 bg-panel p-1">
          <button
            type="button"
            onClick={() => setTab("shopongo")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
              tab === "shopongo" ? "bg-accent text-black font-semibold" : "text-white/70 hover:text-white"
            }`}
          >
            <GitMerge size={13} /> ShopOnGo Sensor Fusion
          </button>
          <button
            type="button"
            onClick={() => setTab("rls")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
              tab === "rls" ? "bg-accent text-black font-semibold" : "text-white/70 hover:text-white"
            }`}
          >
            <Lock size={13} /> Supabase RLS Simulator
          </button>
        </div>
      </motion.div>

      {tab === "shopongo" ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Scenario Selector + Event Stream Ledger */}
          <div className="rounded-4xl border border-white/10 bg-panel p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {SHOPONGO_SCENARIOS.map((sc, i) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => replayScenario(i)}
                    className={`rounded-full px-3 py-1.5 font-mono text-[11px] transition ${
                      scenIdx === i
                        ? "bg-accent font-bold text-black"
                        : "border border-white/10 bg-white/[0.04] text-white/70 hover:text-white"
                    }`}
                  >
                    {sc.name}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => replayScenario(scenIdx)}
                className="inline-flex items-center gap-1 rounded-full border border-sky2/35 bg-sky2/10 px-3 py-1 font-mono text-[10.5px] text-sky2"
              >
                <RotateCcw size={11} /> Replay
              </button>
            </div>

            {/* Timestamped Event Ledger */}
            <div className="mt-5 space-y-2.5">
              {scenario.events.slice(0, visibleSteps).map((ev, idx) => (
                <div
                  key={`${scenario.id}-${idx}`}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 font-mono text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] text-white/40">+{ev.tMs}ms</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                          ev.source === "MOBILE"
                            ? "bg-accent/20 text-accent"
                            : ev.source === "VISION_SIMULATOR"
                              ? "bg-sky2/20 text-sky2"
                              : ev.source === "SHELF_SIMULATOR"
                                ? "bg-amber-400/20 text-amber-300"
                                : "bg-purple-400/20 text-purple-300"
                        }`}
                      >
                        {ev.source}
                      </span>
                      <span className="font-semibold text-white">{ev.type}</span>
                    </div>
                    <p className="mt-1 font-sans text-xs text-white/65">{ev.detail}</p>
                  </div>
                  {ev.confidence !== undefined && (
                    <span className="shrink-0 text-[10.5px] text-sky2">
                      {(ev.confidence * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 3-Stream Reconciliation Outcome */}
          <div className="flex flex-col justify-between gap-4 rounded-4xl border border-white/10 bg-panel p-5 sm:p-6 lg:col-span-5">
            <div>
              <span className="font-mono text-[10px] tracking-[0.22em] text-accent">
                CREPIFY/SHOPONGO · RECONCILIATION ENGINE
              </span>
              <h3 className="mt-1.5 text-lg font-semibold text-white">{scenario.sku}</h3>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl border border-white/10 bg-black/35 p-3">
                  <div className="font-mono text-[9px] text-accent">MOBILE SCAN</div>
                  <div className="mt-1 text-xl font-bold">{scenario.mobileScanned}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/35 p-3">
                  <div className="font-mono text-[9px] text-sky2">CV TRACK</div>
                  <div className="mt-1 text-xl font-bold">{scenario.visionObserved}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/35 p-3">
                  <div className="font-mono text-[9px] text-amber-300">SHELF LOAD</div>
                  <div className="mt-1 text-xl font-bold">{scenario.shelfDeltaGrams}g</div>
                </div>
              </div>

              <div
                className={`mt-4 rounded-3xl border p-4 ${
                  scenario.verdictTone === "ok"
                    ? "border-accent/40 bg-accent/10"
                    : scenario.verdictTone === "warn"
                      ? "border-amber-400/40 bg-amber-400/10"
                      : "border-red-400/40 bg-red-500/10"
                }`}
              >
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.18em]">
                  {scenario.verdictTone === "ok" ? (
                    <CheckCircle2 size={14} className="text-accent" />
                  ) : (
                    <AlertTriangle size={14} className="text-amber-300" />
                  )}
                  <span>DETERMINISTIC AUDIT OUTCOME</span>
                </div>
                <p className="mt-2 font-mono text-xs font-bold text-white">
                  {scenario.itemStatus} → {scenario.overallStatus}
                </p>
              </div>
            </div>

            <a
              href="https://github.com/Crepify/ShopOnGo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-xs text-white/85 transition hover:border-accent/45 hover:text-accent"
            >
              <Play size={12} className="text-accent" /> Inspect ShopOnGo Repo
            </a>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* RLS Controls */}
          <div className="space-y-4 rounded-4xl border border-white/10 bg-panel p-6 lg:col-span-6">
            <div>
              <label className="font-mono text-[10px] tracking-[0.2em] text-white/45">
                1. CALLER JWT ROLE
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { id: "anon", label: "anon (Public Visitor)" },
                  { id: "random_auth", label: "authenticated (Other Email)" },
                  { id: "sole_owner", label: "architrenjeev@gmail.com" },
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id as RlsRole)}
                    className={`rounded-2xl border px-3 py-2.5 text-left font-mono text-[11px] transition ${
                      role === r.id
                        ? "border-accent bg-accent/15 font-bold text-accent"
                        : "border-white/10 bg-black/35 text-white/70 hover:text-white"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-mono text-[10px] tracking-[0.2em] text-white/45">
                2. POSTGRES TABLE OR RPC TARGET
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  "archispace_workspace",
                  "archispace_site_content",
                  "archispace_collab_invites",
                  "submit_collab_invite_rpc",
                  "sign_guestbook_rpc",
                ].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTarget(t as RlsTarget);
                      if (t.endsWith("_rpc")) setOp("EXECUTE RPC");
                      else if (op === "EXECUTE RPC") setOp("SELECT");
                    }}
                    className={`rounded-full border px-3 py-1.5 font-mono text-[11px] transition ${
                      target === t
                        ? "border-sky2 bg-sky2/15 font-semibold text-sky2"
                        : "border-white/10 bg-black/35 text-white/65 hover:text-white"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-mono text-[10px] tracking-[0.2em] text-white/45">
                3. SQL OPERATION
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["SELECT", "WRITE (INSERT/UPDATE/DELETE)", "EXECUTE RPC"] as RlsOp[]).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOp(o)}
                    className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] transition ${
                      op === o
                        ? "border-accent bg-accent font-bold text-black"
                        : "border-white/10 bg-black/35 text-white/65 hover:text-white"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RLS Evaluation Output */}
          <div className="flex flex-col justify-between rounded-4xl border border-white/10 bg-panel p-6 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-white/50">
                  <Database size={13} className="text-accent" /> POSTGRES 15 POLICY PLANNER
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10.5px] font-bold ${
                    rlsResult.allowed
                      ? "bg-accent/20 text-accent"
                      : "bg-red-500/20 text-red-300"
                  }`}
                >
                  {rlsResult.allowed ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                  {rlsResult.code}
                </span>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-[#060908] p-4 font-mono text-xs text-[#d2e8dc]">
                <div className="text-[10px] text-white/40">-- Active Policy / Privilege Trace</div>
                <p className="mt-1.5 leading-relaxed text-accent">{rlsResult.predicate}</p>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-mist">{rlsResult.explanation}</p>
            </div>

            <p className="mt-5 font-mono text-[10.5px] text-white/40">
              Canonical schema: <code className="text-white/75">supabase/personal-workspace.sql</code>
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
