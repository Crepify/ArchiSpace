"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, ChevronDown, Code2, Terminal } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export type BuildLogItem = {
  id: string;
  slug: string;
  title: string;
  tag: string;
  read_time: string;
  summary: string;
  body: string;
  code_snippet: string;
  published: boolean;
  sort_order: number;
};

export const FALLBACK_BUILD_LOGS: BuildLogItem[] = [
  {
    id: "fallback-1",
    slug: "quantizing-civiceye-yolo-int8-for-jsdelivr",
    title: "Quantizing CivicEye YOLO from 25.1 MB FP16 to 12.5 MB INT8 QDQ to Beat jsDelivr's 20 MB Cap",
    tag: "ONNX · EDGE CV",
    read_time: "3 MIN READ",
    summary:
      "How we shrank our 11-class civic hazard detector by 50.2% with <0.8% drift so browsers load it from a global CDN with zero GPU server bills.",
    body: `When we exported our 11-class CivicEye YOLO detector (pothole, garbage, manhole, street-light, fallen-tree, sewage, water-leakage, broken-road, sidewalk, illegal-dumping, other) from PyTorch at opset 17, the FP16 ONNX graph weighed 25.1 MB. jsDelivr enforces a hard 20 MB per-file limit and rejects Git LFS blobs with HTTP 403.

Instead of paying for dedicated model-hosting servers, we applied static INT8 QDQ quantization to produce civiceye-int8.onnx at 12.5 MB. Validated end-to-end in onnxruntime-web WASM across [1, 3, 640, 640] -> [1, 15, 8400] anchors, numerical drift stayed around 0.8% with visually identical bounding boxes — while also catching a subtle coordinate bug where boxes emitted 0..640 letterbox pixel coordinates rather than normalized 0..1.`,
    code_snippet: `// Unpadding 0..640 letterbox coordinates back to original street frame
const x1 = (cx - w / 2 - padX) / scale;
const y1 = (cy - h / 2 - padY) / scale;
const x2 = (cx + w / 2 - padX) / scale;
const y2 = (cy + h / 2 - padY) / scale;`,
    published: true,
    sort_order: 1,
  },
  {
    id: "fallback-2",
    slug: "gated-attention-mil-4096-wsi-patches",
    title: "Gated Attention MIL Across 4,096 Histopathology Patches Without Pixel Annotations",
    tag: "PYTORCH · MIL",
    read_time: "4 MIN READ",
    summary:
      "Training ABMIL and CLAM-SB on 420 PANDA prostate biopsies using slide-level ISUP 0-5 labels and frozen 1024-d ResNet50 bags.",
    body: `Whole-slide gigapixel biopsy scans cannot fit directly into GPU memory, and pathologists rarely paint pixel-by-pixel masks. In prostate-mil-project, we tile tissue regions into 256x256 patches (capped at 4,096 patches per bag), extract 1024-d ResNet50 embeddings, and train a Gated Attention network (Ilse et al., 2018) with embed_dim=512 and attention_dim=256.

Pairing hyperbolic tangent feature activations with a learned sigmoid gate lets the network suppress benign stroma and adipose background while isolating high-grade Gleason 4/5 cribriform glands. Across 3 random seeds (0, 1, 2) with Cosine Annealing, ABMIL reached 0.7281 +/- 0.0132 test Quadratic Weighted Kappa.`,
    code_snippet: `# Gated Attention mechanism (src/models/abmil.py)
a_v = torch.tanh(self.attn_V(h))      # [N, 256] content pathway
a_u = torch.sigmoid(self.attn_U(h))   # [N, 256] learned multiplicative gate
weights = torch.softmax(self.attn_w(a_v * a_u), dim=0)
slide_repr = torch.sum(weights * h, dim=0)`,
    published: true,
    sort_order: 2,
  },
  {
    id: "fallback-3",
    slug: "taming-render-cold-starts-and-sha256-in-metrik",
    title: "Defeating 50s Cold Starts & Tamper-Proofing Legal Metrology Certificates in MetrikAI",
    tag: "FASTAPI · SYSTEMS",
    read_time: "3 MIN READ",
    summary:
      "Pre-warming free-tier FastAPI OCR containers on page mount, downscaling 12 MP field photos client-side, and publishing SHA-256 checksums.",
    body: `During Smart India Hackathon (SIH26036 — Legal Metrology), field inspectors testing our mobile verification flow hit two real-world bottlenecks: 12 MP smartphone photos stalled over 4G uploads, and idle FastAPI OCR containers took 30-50 seconds to cold-boot.

We solved both without upgrading cloud tiers: the client fires an asynchronous GET /health wake-up ping the instant the verification screen mounts, resizes camera captures on an HTML5 canvas to <=1200px (JPEG 0.85) before multipart POST /ocr, falls back to in-browser WASM OCR if offline, and pairs every downloadable build and QR certificate with SHA-256 verification.`,
    code_snippet: `void fetch(\`\${OCR_API}/health\`, { mode: "cors" }).catch(() => null);
const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
canvas.toBlob((blob) => formData.append("file", blob, "scaleplate.jpg"), "image/jpeg", 0.85);`,
    published: true,
    sort_order: 3,
  },
  {
    id: "fallback-4",
    slug: "bottle-cap-math-offline-pwa-agripulse",
    title: "Why AgriPulse Translates 2.5 kg/ha Into Knapsack Bottle-Caps for Smallholder Farmers",
    tag: "PWA · PRODUCT",
    read_time: "2 MIN READ",
    summary:
      "Designing offline-first WebGPU leaf triage and practical vernacular dosage math for NexHack 2.0 (IITM Delhi).",
    body: `Most agricultural AI demos stop at printing a Latin pathogen name and an academic recommendation like "Apply 2.5 kg/ha Mancozeb". In rural field interviews and NexHack 2.0 prep, we realized smallholder farmers mix agrochemicals into 15-liter knapsack sprayers without digital scales.

AgriPulse combines local on-device leaf scanning with deterministic bottle-cap arithmetic ("Mix 2 standard 15mL caps per 15L tank"), vernacular audio guidance, and live APMC Mandi wholesale rate comparison so farmers avoid both crop burn and middleman underpricing.`,
    code_snippet: `const totalMlNeeded = acreage * recommendedMlPerAcre;
const tanksRequired = Math.ceil((acreage * waterLitersPerAcre) / 15);
const capsPer15LTank = Math.max(0.5, Math.round((totalMlNeeded / tanksRequired / 15) * 2) / 2);`,
    published: true,
    sort_order: 4,
  },
];

export default function BuildLogsSection() {
  const [logs, setLogs] = useState<BuildLogItem[]>(FALLBACK_BUILD_LOGS);
  const [openSlug, setOpenSlug] = useState<string>(FALLBACK_BUILD_LOGS[0].slug);

  useEffect(() => {
    let mounted = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .from("archispace_build_logs")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (mounted && Array.isArray(data) && data.length > 0) {
          setLogs(data as BuildLogItem[]);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section id="logs" className="relative mx-auto max-w-6xl scroll-mt-28 px-5 py-24">
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
      >
        <p className="font-mono text-[11px] tracking-[0.3em] text-accent">
          ENGINEERING FIELD NOTES · SUPABASE SYNCED
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Hard bugs, real constraints, and how we fixed them.
        </h2>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mist">
          Short backend &amp; ML notes straight from our repos — editable live from my private{" "}
          <code className="font-mono text-xs text-white/80">/owner</code> console.
        </p>
      </motion.div>

      <div className="mt-9 space-y-3.5">
        {logs.map((log) => {
          const isOpen = openSlug === log.slug;
          return (
            <article
              key={log.slug}
              className={`overflow-hidden rounded-3xl border transition ${
                isOpen ? "border-accent/40 bg-panel" : "border-white/10 bg-panel/70 hover:border-white/20"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenSlug(isOpen ? "" : log.slug)}
                className="flex w-full items-start justify-between gap-4 p-5 text-left sm:p-6"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.18em]">
                    <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-accent">{log.tag}</span>
                    <span className="text-white/40">{log.read_time}</span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight text-white sm:text-xl">
                    {log.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-mist">{log.summary}</p>
                </div>
                <span
                  className={`mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition ${
                    isOpen ? "rotate-180 border-accent/40 text-accent" : ""
                  }`}
                >
                  <ChevronDown size={15} />
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-white/10 px-5 pb-6 pt-5 sm:px-6">
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="space-y-3 text-sm leading-relaxed text-white/80 lg:col-span-7">
                      {log.body.split("\n\n").map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>

                    {log.code_snippet && (
                      <div className="rounded-2xl border border-white/10 bg-[#060908] p-4 lg:col-span-5">
                        <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-accent">
                          <span className="inline-flex items-center gap-1.5">
                            <Code2 size={12} /> IMPLEMENTATION SNIPPET
                          </span>
                          <Terminal size={12} className="text-white/35" />
                        </div>
                        <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#d2e8dc]">
                          {log.code_snippet}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-2 font-mono text-[11px] text-white/40">
        <BookOpen size={13} className="text-accent" />
        <span>Stored in public.archispace_build_logs · Protected by sole-owner RLS</span>
      </div>
    </section>
  );
}
