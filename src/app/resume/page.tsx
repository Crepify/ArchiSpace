"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Github, Mail, MapPin, Printer, Sparkles } from "lucide-react";
import { useSiteContent } from "@/hooks/useSiteContent";
import { OWNER_EMAIL } from "@/data/content";

export default function ResumePage() {
  const { profile, projects, certificates, hackathons, nowStatus } = useSiteContent();
  const githubShort = profile.github.replace(/^https?:\/\//, "");
  const siteShort = profile.siteUrl.replace(/^https?:\/\//, "");

  return (
    <main className="mx-auto max-w-4xl px-5 pb-20 pt-28 print:max-w-none print:p-0">
      {/* Screen-only Action Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs text-white/80 transition hover:bg-white/[0.09]"
          >
            <ArrowLeft size={13} /> Back to Desk
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-accent">
            <Sparkles size={11} /> LIVE SYNCED WITH SUPABASE CMS
          </span>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-black transition hover:brightness-110"
        >
          <Printer size={14} /> Export / Print 1-Page PDF
        </button>
      </div>

      {/* Resume Sheet */}
      <article className="rounded-3xl border border-white/12 bg-[#0b0f0d] p-7 text-white shadow-[0_30px_100px_rgba(0,0,0,0.65)] sm:p-10 print:rounded-none print:border-0 print:bg-white print:p-0 print:text-slate-900 print:shadow-none">
        {/* Header */}
        <header className="border-b border-white/12 pb-5 print:border-slate-300 print:pb-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-3xl font-bold tracking-tight print:text-2xl">{profile.name}</h1>
              <p className="mt-1 text-sm font-medium text-accent print:text-slate-700">
                {profile.headline} · Co-Builder @ 404 Error Found
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-white/70 print:text-[11px] print:text-slate-700">
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {profile.location}
              </span>
              <a href={`mailto:${OWNER_EMAIL}`} className="inline-flex items-center gap-1 hover:underline">
                <Mail size={12} /> {OWNER_EMAIL}
              </a>
              <a
                href={profile.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <Github size={12} /> {githubShort}
              </a>
              <a
                href={profile.siteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <ExternalLink size={12} /> {siteShort}
              </a>
            </div>
          </div>

          <p className="mt-3 text-[13.5px] leading-relaxed text-white/75 print:mt-2 print:text-[11.5px] print:text-slate-700">
            Backend-focused B.Tech Artificial Intelligence &amp; Data Science undergraduate building real-world public-interest
            systems, offline-first PWAs, quantized edge computer-vision pipelines, and weakly supervised PyTorch
            histopathology models.
          </p>
        </header>

        {/* Education */}
        <section className="mt-5 print:mt-3.5">
          <h2 className="font-mono text-[11px] font-bold tracking-[0.22em] text-accent print:text-slate-900">
            EDUCATION
          </h2>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">
                {nowStatus.campus} — B.Tech Artificial Intelligence &amp; Data Science
              </h3>
              <p className="text-xs text-white/65 print:text-slate-600">
                {nowStatus.semester} · Coursework: Linear Algebra, Problem Solving &amp; C, Discrete Mathematics, Computer Hardware &amp; Systems
              </p>
            </div>
            <span className="font-mono text-xs text-white/60 print:text-slate-600">Bengaluru, IN · 2026 – 2030</span>
          </div>
        </section>

        {/* Technical Stack */}
        <section className="mt-5 print:mt-3.5">
          <h2 className="font-mono text-[11px] font-bold tracking-[0.22em] text-accent print:text-slate-900">
            TECHNICAL SKILLS
          </h2>
          <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs leading-relaxed text-white/80 sm:grid-cols-2 print:grid-cols-2 print:text-[11px] print:text-slate-800">
            <div>
              <b className="text-white print:text-slate-900">Backend &amp; Data:</b> Python, TypeScript, FastAPI, Next.js App Router, PostgreSQL, Supabase (Auth, RLS, Realtime, Storage), Prisma, REST APIs
            </div>
            <div>
              <b className="text-white print:text-slate-900">AI, CV &amp; Systems:</b> PyTorch 2.0 (ABMIL, CLAM-SB, TransMIL), YOLOv8 ONNX INT8 Quantization, onnxruntime-web, Tesseract WASM, Linux, Git, Three.js
            </div>
          </div>
        </section>

        {/* Shipped Engineering Projects & ML Research */}
        <section className="mt-5 print:mt-3.5">
          <h2 className="font-mono text-[11px] font-bold tracking-[0.22em] text-accent print:text-slate-900">
            ENGINEERING PROJECTS &amp; APPLIED ML
          </h2>
          <div className="mt-2.5 space-y-3 print:space-y-2">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  From Patches to Prognosis — Weakly Supervised MIL for Prostate Cancer Grading
                </h3>
                <span className="font-mono text-[11px] text-white/55 print:text-slate-600">
                  PyTorch 2.0 · ResNet50 · PANDA WSI
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-white/75 print:text-[11px] print:text-slate-700">
                Implemented Gated Attention MIL (ABMIL), CLAM-SB instance clustering, and TransMIL over 4,096-patch bags
                (1024-d ResNet50 features) across 420 PANDA biopsies, achieving <b>0.7281 ± 0.0132</b> 3-seed test Quadratic Weighted Kappa.
              </p>
            </div>

            {projects.map((p) => (
              <div key={p.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold">
                    {p.title}{" "}
                    <span className="font-normal text-white/55 print:text-slate-600">— {p.context}</span>
                  </h3>
                  {p.url && (
                    <span className="font-mono text-[11px] text-accent print:text-slate-600">
                      {p.url.replace(/^https?:\/\//, "")}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-white/75 print:text-[11px] print:text-slate-700">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Hackathons & Earned Credentials */}
        <section className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 print:mt-3.5 print:grid-cols-2 print:gap-4">
          <div>
            <h2 className="font-mono text-[11px] font-bold tracking-[0.22em] text-accent print:text-slate-900">
              HACKATHONS (404 ERROR FOUND)
            </h2>
            <ul className="mt-2 space-y-1.5 text-xs text-white/80 print:text-[11px] print:text-slate-700">
              {hackathons.map((h) => (
                <li key={h.id}>
                  <b className="text-white print:text-slate-900">{h.event}</b> ({h.project}) — {h.outcome}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-mono text-[11px] font-bold tracking-[0.22em] text-accent print:text-slate-900">
              CERTIFICATIONS
            </h2>
            <ul className="mt-2 space-y-1.5 text-xs text-white/80 print:text-[11px] print:text-slate-700">
              {certificates.map((c) => (
                <li key={c.id}>
                  <b className="text-white print:text-slate-900">{c.title}</b> — {c.issuer} ({c.date})
                </li>
              ))}
            </ul>
          </div>
        </section>
      </article>
    </main>
  );
}
