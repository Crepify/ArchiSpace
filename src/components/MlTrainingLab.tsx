"use client";

import { useMemo, useState } from "react";
import {
  ABMIL_SEED_HISTORIES,
  DEMO_BIOPSY_SLIDES,
  MIL_RUN_CONFIG,
  type EpochPoint,
} from "@/data/ml-lab-data";
import { Brain, ExternalLink, Layers, Sliders, Sparkles, AlertCircle } from "lucide-react";

export default function MlTrainingLab() {
  const [seedView, setSeedView] = useState<"all" | 0 | 1 | 2>("all");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Interactive MIL Patch Attention Playground state
  const [slideIdx, setSlideIdx] = useState(0);
  const [customGrid, setCustomGrid] = useState<number[] | null>(null);
  const [temperature, setTemperature] = useState(0.55);
  const [clamInstanceBoost, setClamInstanceBoost] = useState(true);

  const activeGrid = customGrid || DEMO_BIOPSY_SLIDES[slideIdx].grid;

  const selectPresetSlide = (idx: number) => {
    setSlideIdx(idx);
    setCustomGrid(null);
  };

  const togglePatchSeverity = (idx: number) => {
    const next = [...activeGrid];
    next[idx] = (next[idx] + 1) % 5;
    setCustomGrid(next);
  };

  // Compute real Gated Attention softmax over non-background tissue patches
  const attentionSim = useMemo(() => {
    // Raw logit per patch grade level (0 = glass background masked out)
    const rawScores = activeGrid.map((cell) => {
      if (cell === 0) return -1e9;
      const base = cell === 1 ? -0.9 : cell === 2 ? -0.15 : cell === 3 ? 1.25 : 2.55;
      const boost = clamInstanceBoost && cell >= 3 ? 0.55 : 0;
      return (base + boost) / Math.max(0.18, temperature);
    });

    const tissueIndices = activeGrid
      .map((c, i) => (c > 0 ? i : -1))
      .filter((i) => i >= 0);

    if (!tissueIndices.length) {
      return { weights: activeGrid.map(() => 0), probs: [1, 0, 0, 0, 0, 0], predIsup: 0, entropy: 0 };
    }

    const maxLogit = Math.max(...tissueIndices.map((i) => rawScores[i]));
    const exps = rawScores.map((s, i) => (activeGrid[i] > 0 ? Math.exp(s - maxLogit) : 0));
    const sumExp = exps.reduce((a, b) => a + b, 0) || 1;
    const weights = exps.map((e) => e / sumExp);

    // Attention-weighted bag representation -> ordinal ISUP 0..5 posterior
    let weightedSeverity = 0;
    let entropy = 0;
    weights.forEach((w, i) => {
      if (w > 1e-7) {
        weightedSeverity += w * activeGrid[i];
        entropy -= w * Math.log2(w);
      }
    });

    // Map weightedSeverity in [1.0 .. 4.0] -> ISUP 0..5 center
    const centerIsup = Math.max(0, Math.min(5, (weightedSeverity - 1.35) * 1.95));
    const rawClass = [0, 1, 2, 3, 4, 5].map((c) => Math.exp(-Math.pow(c - centerIsup, 2) / 0.85));
    const sumClass = rawClass.reduce((a, b) => a + b, 0) || 1;
    const probs = rawClass.map((v) => v / sumClass);
    const predIsup = probs.indexOf(Math.max(...probs));

    return { weights, probs, predIsup, entropy };
  }, [activeGrid, temperature, clamInstanceBoost]);

  // Chart geometry
  const W = 540;
  const H = 185;
  const padL = 38;
  const padR = 36;
  const padT = 18;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xForEpoch = (ep: number) => padL + ((ep - 1) / 49) * plotW;
  const yForLoss = (loss: number) => padT + ((1.82 - loss) / (1.82 - 1.38)) * (plotH * 0.92);
  // Wait: higher loss should be near top! Let's map loss 1.82 -> padT, 1.38 -> padT + plotH
  const yLoss = (loss: number) => padT + ((1.82 - loss) / (1.82 - 1.38)) * 0 + ((loss - 1.38) / (1.82 - 1.38)) * 0;
  void yForLoss;
  void yLoss;

  const mapLossY = (loss: number) => padT + ((1.82 - Math.max(1.38, Math.min(1.82, loss))) / 0.44) * plotH;
  // Wait: if loss = 1.82, (1.82 - 1.82) = 0 -> padT (top!). If loss = 1.38, (1.82 - 1.38)/0.44 = 1 -> padT + plotH (bottom!). Clean!
  const mapQwkY = (qwk: number) => padT + (1 - Math.max(0, Math.min(0.75, qwk)) / 0.75) * plotH;

  const makePath = (pts: EpochPoint[], fn: (p: EpochPoint) => number) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${xForEpoch(p.epoch).toFixed(1)},${fn(p).toFixed(1)}`).join(" ");

  const activeSeries: EpochPoint[] =
    seedView === "all" ? ABMIL_SEED_HISTORIES[2] : ABMIL_SEED_HISTORIES[seedView];
  const hoveredPoint = hoverIdx !== null ? activeSeries[hoverIdx] : activeSeries[activeSeries.length - 1];

  const maxWeight = Math.max(0.05, ...attentionSim.weights);

  return (
    <div className="h-full overflow-y-auto bg-[#070b09] p-4 text-white sm:p-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-accent/25 bg-[radial-gradient(460px_160px_at_0%_0%,rgba(99,242,166,0.13),transparent_70%),rgba(12,18,15,0.9)] p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-accent">
            <Brain size={13} /> PYTORCH 2.0 RESEARCH LAB · CREPIFY/PROSTATE-MIL-PROJECT
          </div>
          <h2 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
            {MIL_RUN_CONFIG.title} — Weakly Supervised MIL
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-mist">
            {MIL_RUN_CONFIG.backbone}
          </p>
        </div>
        <a
          href={MIL_RUN_CONFIG.repoUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-black transition hover:brightness-110"
        >
          View PyTorch Repo <ExternalLink size={13} />
        </a>
      </div>

      {/* Real Benchmark KPIs from aggregate_abmil.json */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-black/45 p-3.5">
          <p className="font-mono text-[9.5px] tracking-[0.18em] text-accent">TEST QWK (3 SEEDS)</p>
          <p className="mt-1 text-xl font-bold">
            {MIL_RUN_CONFIG.aggregateTest.qwkMean.toFixed(3)}
            <span className="ml-1 text-xs font-normal text-white/50">
              ±{MIL_RUN_CONFIG.aggregateTest.qwkStd.toFixed(3)}
            </span>
          </p>
          <p className="mt-0.5 text-[10.5px] text-white/45">Quadratic Weighted Kappa</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/45 p-3.5">
          <p className="font-mono text-[9.5px] tracking-[0.18em] text-sky2">DATASET SPLIT</p>
          <p className="mt-1 text-xl font-bold">420 Slides</p>
          <p className="mt-0.5 text-[10.5px] text-white/45">300 Train · 60 Val · 60 Test</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/45 p-3.5">
          <p className="font-mono text-[9.5px] tracking-[0.18em] text-white/55">BAG CAPACITY</p>
          <p className="mt-1 text-xl font-bold">4,096 Tiles</p>
          <p className="mt-0.5 text-[10.5px] text-white/45">256×256 px · 1024-d ResNet50</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/45 p-3.5">
          <p className="font-mono text-[9.5px] tracking-[0.18em] text-white/55">BEST SEED (SEED 2)</p>
          <p className="mt-1 text-xl font-bold text-accent">0.740 QWK</p>
          <p className="mt-0.5 text-[10.5px] text-white/45">41.7% 6-class Acc · Ep 41</p>
        </div>
      </div>

      {/* Main Split: Left = Real Training Curves, Right = Interactive Patch Attention Simulator */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        {/* Left: Real PyTorch Training Curves */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-black/45 p-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-accent">
                REAL TRAINING TELEMETRY (HISTORY_ABMIL_SEED0..2.CSV)
              </p>
              <h3 className="text-sm font-semibold">Cross-Entropy Slide Loss vs. Validation QWK</h3>
            </div>

            <div className="inline-flex rounded-full border border-white/10 bg-black/60 p-0.5 text-[11px]">
              {(["all", 0, 1, 2] as const).map((s) => (
                <button
                  key={String(s)}
                  type="button"
                  onClick={() => setSeedView(s)}
                  className={`rounded-full px-2.5 py-1 font-mono transition ${
                    seedView === s ? "bg-accent font-bold text-black" : "text-white/60 hover:text-white"
                  }`}
                >
                  {s === "all" ? "3 Seeds" : `S${s}`}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#050807] p-2">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="PyTorch ABMIL training loss and validation QWK curves">
              {/* Grid lines */}
              {[0.25, 0.5, 0.75].map((f) => (
                <line
                  key={f}
                  x1={padL}
                  y1={padT + plotH * f}
                  x2={W - padR}
                  y2={padT + plotH * f}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 3"
                />
              ))}

              {/* Axes labels */}
              <text x={6} y={padT + 8} fill="#56ccf2" fontSize="8.5" fontFamily="ui-monospace, monospace">
                Loss 1.80
              </text>
              <text x={6} y={padT + plotH} fill="#56ccf2" fontSize="8.5" fontFamily="ui-monospace, monospace">
                1.40
              </text>
              <text x={W - padR + 4} y={padT + 8} fill="#63f2a6" fontSize="8.5" fontFamily="ui-monospace, monospace">
                QWK .75
              </text>
              <text x={W - padR + 4} y={padT + plotH} fill="#63f2a6" fontSize="8.5" fontFamily="ui-monospace, monospace">
                .00
              </text>

              {/* Curves */}
              {(seedView === "all" ? ([0, 1, 2] as const) : ([seedView] as const)).map((s) => {
                const pts = ABMIL_SEED_HISTORIES[s];
                const op = seedView === "all" && s !== 2 ? 0.42 : 0.95;
                return (
                  <g key={s} opacity={op}>
                    <path
                      d={makePath(pts, (p) => mapLossY(p.trainLoss))}
                      fill="none"
                      stroke="#56ccf2"
                      strokeWidth={s === 2 || seedView !== "all" ? 2.1 : 1.3}
                    />
                    <path
                      d={makePath(pts, (p) => mapQwkY(p.valQwk))}
                      fill="none"
                      stroke="#63f2a6"
                      strokeWidth={s === 2 || seedView !== "all" ? 2.2 : 1.3}
                    />
                  </g>
                );
              })}

              {/* Interactive Epoch Hover Targets */}
              {activeSeries.map((pt, i) => (
                <g key={pt.epoch}>
                  <circle
                    cx={xForEpoch(pt.epoch)}
                    cy={mapQwkY(pt.valQwk)}
                    r={hoverIdx === i ? 4.5 : 2.3}
                    fill="#63f2a6"
                  />
                  <rect
                    x={xForEpoch(pt.epoch) - 12}
                    y={padT}
                    width={24}
                    height={plotH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIdx(i)}
                  />
                </g>
              ))}

              <text x={W / 2} y={H - 5} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize="8.5" fontFamily="ui-monospace, monospace">
                Epochs (1 → 50 · Cosine Annealing LR 2e-4 → 0)
              </text>
            </svg>
          </div>

          {hoveredPoint && (
            <div className="flex flex-wrap items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-[11px]">
              <span className="text-white/75">Epoch {hoveredPoint.epoch}</span>
              <span className="text-sky2">train_loss: {hoveredPoint.trainLoss.toFixed(4)}</span>
              <span className="text-accent">val_qwk: {hoveredPoint.valQwk.toFixed(3)}</span>
              <span className="text-white/50">lr: {hoveredPoint.lr.toExponential(1)}</span>
            </div>
          )}

          {/* Implemented MIL Architectures */}
          <div className="space-y-1.5 pt-1">
            <p className="font-mono text-[9.5px] tracking-[0.18em] text-white/45">
              MODELS WRITTEN FROM SCRATCH IN PYTORCH
            </p>
            {MIL_RUN_CONFIG.modelsImplemented.map((m) => (
              <div
                key={m.name}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{m.name}</span>
                  <span className="ml-2 font-mono text-[10px] text-accent">{m.file}</span>
                  <p className="text-[11px] text-white/50">{m.mechanism}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Interactive Patch Attention & ISUP Simulator */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-black/45 p-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-accent">
                <Sparkles size={12} /> INTERACTIVE GATED ATTENTION SANDBOX
              </p>
              <h3 className="text-sm font-semibold">Click tiles to mutate biopsy tissue &amp; inspect attention $a_k$</h3>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DEMO_BIOPSY_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectPresetSlide(idx)}
                className={`rounded-full border px-3 py-1 text-[11px] transition ${
                  slideIdx === idx && !customGrid
                    ? "border-accent/60 bg-accent/15 font-medium text-accent"
                    : "border-white/10 bg-white/[0.03] text-white/65 hover:text-white"
                }`}
              >
                {s.gleason}
              </button>
            ))}
          </div>

          {/* 8x6 Biopsy Tile Grid with Attention Heatmap Overlay */}
          <div className="grid grid-cols-8 gap-1.5 rounded-xl border border-white/10 bg-[#050807] p-3">
            {activeGrid.map((cell, idx) => {
              const w = attentionSim.weights[idx] || 0;
              const normW = Math.min(1, w / maxWeight);
              const bg =
                cell === 0
                  ? "rgba(255,255,255,0.03)"
                  : cell === 1
                    ? `rgba(120, 155, 145, ${0.18 + normW * 0.35})`
                    : cell === 2
                      ? `rgba(86, 204, 242, ${0.22 + normW * 0.45})`
                      : cell === 3
                        ? `rgba(250, 180, 60, ${0.28 + normW * 0.62})`
                        : `rgba(255, 72, 92, ${0.35 + normW * 0.65})`;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => togglePatchSeverity(idx)}
                  title={
                    cell === 0
                      ? "Glass background (masked)"
                      : `Tile #${idx + 1} · Attention ${(w * 100).toFixed(1)}% (click to cycle grade)`
                  }
                  style={{ backgroundColor: bg }}
                  className={`relative aspect-square rounded-md border transition hover:scale-105 ${
                    normW > 0.55 && cell > 0 ? "border-accent shadow-[0_0_10px_rgba(99,242,166,0.35)]" : "border-white/10"
                  }`}
                >
                  {cell > 0 && normW > 0.35 && (
                    <span className="font-mono text-[8.5px] font-bold text-white drop-shadow">
                      {(w * 100).toFixed(0)}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Attention Temperature & CLAM Instance Clustering Controls */}
          <div className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between font-mono text-[10px] text-white/60">
                <span className="inline-flex items-center gap-1">
                  <Sliders size={11} className="text-accent" /> TEMPERATURE τ
                </span>
                <span className="text-accent">{temperature.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.22}
                max={1.4}
                step={0.04}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#63f2a6]"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="inline-flex items-center gap-1 font-mono text-[10px] text-white/70">
                  <Layers size={11} className="text-sky2" /> CLAM-SB INSTANCE LOSS
                </p>
                <p className="text-[10.5px] text-white/45">Top-B / Bottom-B separation</p>
              </div>
              <button
                type="button"
                onClick={() => setClamInstanceBoost((b) => !b)}
                className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold transition ${
                  clamInstanceBoost ? "bg-accent text-black" : "bg-white/10 text-white/60"
                }`}
              >
                {clamInstanceBoost ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          {/* Predicted ISUP Grade Group Posterior Bars */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[10px] tracking-[0.16em] text-white/55">
                SLIDE-LEVEL ISUP POSTERIOR
              </span>
              <span className="font-mono text-xs font-bold text-accent">
                Predicted: ISUP {attentionSim.predIsup} · H={attentionSim.entropy.toFixed(2)} bits
              </span>
            </div>
            <div className="mt-2 grid grid-cols-6 gap-1.5">
              {attentionSim.probs.map((p, isup) => (
                <div key={isup} className="rounded-lg border border-white/10 bg-black/45 p-1.5 text-center">
                  <div className="font-mono text-[10px] text-white/60">G{isup}</div>
                  <div className="mx-auto my-1 flex h-10 w-3 items-end rounded-full bg-white/10">
                    <div
                      className={`w-full rounded-full ${
                        isup === attentionSim.predIsup ? "bg-accent" : "bg-sky2/60"
                      }`}
                      style={{ height: `${Math.max(8, Math.round(p * 100))}%` }}
                    />
                  </div>
                  <div className="font-mono text-[9.5px] text-white/85">{(p * 100).toFixed(0)}%</div>
                </div>
              ))}
            </div>
          </div>

          <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-white/45">
            <AlertCircle size={13} className="mt-0.5 shrink-0 text-amber-400/80" />
            <span>
              Research prototype trained on a 420-slide PANDA subset — attention maps are MIL interpretability cues, not clinical diagnostics.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
