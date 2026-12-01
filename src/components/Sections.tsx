"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Github,
  FileText,
  MessageSquare,
  Server,
  Code2,
  GitBranch,
  Rocket,
  Database,
  Sparkles,
  Gamepad2,
  Globe,
  Layout,
  Brain,
  ExternalLink,
  X,
  CheckCircle2,
  Calculator,
  Radio,
} from "lucide-react";
import { useSiteContent } from "@/hooks/useSiteContent";
import type { Certificate } from "@/data/content";
import type { GithubPulseResponse } from "@/app/api/github-pulse/route";

const skillIcons = [Server, Code2, GitBranch, Rocket, Database, Sparkles, Gamepad2, Globe, Layout, Brain];

const rise = {
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-70px" },
};

export function ToolkitMarquee() {
  const { profile } = useSiteContent();
  const list = profile.skills?.length ? profile.skills : [];
  const row = [...list, ...list];
  return (
    <section aria-label="Toolkit" className="border-y border-white/[0.06] py-10">
      <p className="mb-6 text-center font-mono text-[10px] tracking-[0.3em] text-white/35">
        TOOLKIT · WHAT I ACTUALLY USE &amp; LEARN
      </p>
      <div className="marquee overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="marquee-track flex w-max items-center gap-3 pr-3">
          {row.map((s, i) => {
            const Icon = skillIcons[i % skillIcons.length];
            return (
              <span
                key={i}
                className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm text-white/75"
              >
                <Icon size={15} className="text-accent/80" /> {s}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function About() {
  const { profile, nowStatus } = useSiteContent();
  const [ghPulse, setGhPulse] = useState<GithubPulseResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const r = await fetch("/api/github-pulse");
        const d: GithubPulseResponse | null = r.ok ? await r.json() : null;
        if (mounted && d) setGhPulse(d);

        // If server was behind an offline build/proxy, refresh directly from GitHub CORS API in browser
        if (d && !d.live) {
          const [uRes, reposRes] = await Promise.all([
            fetch("https://api.github.com/users/Crepify"),
            fetch("https://api.github.com/users/Crepify/repos?sort=pushed&per_page=6"),
          ]);
          if (uRes.ok && reposRes.ok) {
            const u = await uRes.json();
            const repos = await reposRes.json();
            if (mounted && Array.isArray(repos) && repos.length > 0) {
              const langs = Array.from(
                new Set(repos.map((x: { language?: string | null }) => x.language).filter(Boolean) as string[]),
              ).slice(0, 5);
              setGhPulse({
                username: u.login || "Crepify",
                profileUrl: u.html_url || "https://github.com/Crepify",
                publicRepos: Number(u.public_repos ?? repos.length),
                followers: Number(u.followers ?? 0),
                latestRepo: {
                  name: repos[0].name,
                  url: repos[0].html_url,
                  pushedAt: repos[0].pushed_at,
                  language: repos[0].language || null,
                  description: repos[0].description || null,
                },
                recentRepos: repos.slice(0, 4).map((x: { name: string; html_url: string; pushed_at: string; language?: string | null }) => ({
                  name: x.name,
                  url: x.html_url,
                  pushedAt: x.pushed_at,
                  language: x.language || null,
                })),
                topLanguages: langs.length ? langs : d.topLanguages,
                live: true,
              });
            }
          }
        }
      } catch {
        // keep clean state
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section id="about" className="mx-auto max-w-6xl scroll-mt-28 px-5 py-24">
      <div className="grid gap-10 md:grid-cols-12">
        <motion.div {...rise} transition={{ duration: 0.6 }} className="space-y-4 md:col-span-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.3em] text-accent">ABOUT ME</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              The person
              <br />
              behind the desk.
            </h2>
          </div>

          {/* Live Now / Semester Status Card */}
          <div className="rounded-3xl border border-white/10 bg-panel p-5">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-accent">
              <Radio size={13} className="animate-pulse" /> RIGHT NOW · {nowStatus.updatedLabel.toUpperCase()}
            </div>
            <p className="mt-2.5 text-sm font-medium text-white/90">{nowStatus.semester}</p>
            <p className="mt-1 text-xs text-white/55">{nowStatus.campus}</p>
            <p className="mt-3 border-t border-white/[0.07] pt-3 text-xs leading-relaxed text-mist">
              <span className="text-white/80">Focus:</span> {nowStatus.focus}
            </p>
          </div>

          {/* Live GitHub Activity Pulse Card */}
          {ghPulse && (
            <div className="rounded-3xl border border-white/10 bg-panel p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-accent">
                  <Github size={12} /> GITHUB PULSE · @{ghPulse.username.toUpperCase()}
                </span>
                <span className="font-mono text-[10px] text-white/45">
                  {ghPulse.publicRepos} repos
                </span>
              </div>
              {ghPulse.latestRepo && (
                <div className="mt-2.5">
                  <p className="text-xs text-white/50">Latest push:</p>
                  <a
                    href={ghPulse.latestRepo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-white hover:text-accent"
                  >
                    {ghPulse.latestRepo.name} <ExternalLink size={12} className="text-accent" />
                  </a>
                  <p className="mt-0.5 font-mono text-[10px] text-white/40">
                    {new Date(ghPulse.latestRepo.pushedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                    {ghPulse.latestRepo.language ? ` · ${ghPulse.latestRepo.language}` : ""}
                  </p>
                </div>
              )}
              {ghPulse.topLanguages.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-3">
                  {ghPulse.topLanguages.map((lang) => (
                    <span
                      key={lang}
                      className="rounded-full bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-white/65"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.div>

        <motion.div {...rise} transition={{ duration: 0.6, delay: 0.08 }} className="space-y-5 md:col-span-8">
          {profile.bio.map((para, i) => (
            <p key={i} className="max-w-2xl text-[15px] leading-[1.85] text-white/70">
              {para}
            </p>
          ))}
          <div className="flex flex-wrap gap-2 pt-2">
            {[
              "Mechanical + Electrical · EXPLORING",
              "Gaming",
              "Cars & bikes",
              "Electronics",
              "Iron Man fan",
              "Startup dream · 404 Error Found",
            ].map((t) => (
              <span
                key={t}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs text-white/60"
              >
                {t}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function Journey() {
  const { hackathons, certificates } = useSiteContent();
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);

  return (
    <section
      id="certificates"
      aria-label="Hackathons and certificates"
      className="mx-auto max-w-6xl scroll-mt-28 px-5 pb-24"
    >
      <motion.div {...rise} transition={{ duration: 0.6 }} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-accent">CERTIFICATES &amp; HACKATHONS</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Verified credentials &amp; where I&apos;ve shown up.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-mist">
            Real certificates and national hackathons — click any certificate to inspect the full document or open the official PDF.
          </p>
        </div>
      </motion.div>

      {/* Earned Certificates Grid */}
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {certificates.map((cert, i) => (
          <motion.article
            key={cert.id}
            {...rise}
            transition={{ duration: 0.55, delay: i * 0.08 }}
            className="group flex flex-col overflow-hidden rounded-4xl border border-white/10 bg-panel transition duration-300 hover:-translate-y-1 hover:border-accent/40"
          >
            <button
              type="button"
              onClick={() => setSelectedCert(cert)}
              className="relative aspect-[16/11] w-full overflow-hidden bg-[#0a0f0d] text-left"
              aria-label={`Inspect ${cert.title}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cert.image}
                alt={cert.title}
                className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.03]"
              />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-accent backdrop-blur-md">
                <CheckCircle2 size={12} /> {cert.badge.toUpperCase()}
              </span>
              <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-white/80 opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                CLICK TO ZOOM
              </span>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
              <div>
                <p className="font-mono text-[10px] tracking-[0.2em] text-white/45">
                  {cert.issuer.toUpperCase()} · {cert.date.toUpperCase()}
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight">{cert.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist">{cert.description}</p>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCert(cert)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-4 py-2 text-xs font-medium text-white/90 transition hover:bg-white/[0.13]"
                >
                  Inspect certificate
                </button>
                {cert.pdfUrl && (
                  <a
                    href={cert.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-4 py-2 text-xs font-medium text-accent transition hover:bg-accent/20"
                  >
                    Official PDF <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      {/* Hackathons + Academic Suite Card */}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {hackathons.map((h, i) => (
          <motion.article
            key={h.id || h.event}
            {...rise}
            transition={{ duration: 0.55, delay: i * 0.07 }}
            className="rounded-4xl border border-white/10 bg-panel p-7 transition hover:-translate-y-1 hover:border-white/25"
          >
            <Award size={19} className="text-accent" />
            <h3 className="mt-4 text-lg font-semibold">{h.event}</h3>
            <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-white/40">{h.project.toUpperCase()}</p>
            <p className="mt-3 text-sm leading-relaxed text-mist">{h.outcome}</p>
          </motion.article>
        ))}

        <motion.article
          {...rise}
          transition={{ duration: 0.55, delay: 0.14 }}
          className="flex flex-col justify-between rounded-4xl border border-accent/25 bg-[radial-gradient(400px_220px_at_0%_0%,rgba(99,242,166,0.12),transparent_70%),rgba(255,255,255,0.03)] p-7"
        >
          <div>
            <Calculator size={19} className="text-accent" />
            <h3 className="mt-4 text-lg font-semibold">Amrita Marks OCR &amp; Relative SGPA</h3>
            <p className="mt-2 text-sm leading-relaxed text-mist">
              Drop a screenshot from <span className="font-mono text-xs text-white/80">students.amrita.edu</span> to auto-fill every quiz &amp; mid-term, simulate relative-grading bell curves, and compute your SGPA.
            </p>
          </div>
          <Link
            href="/tools"
            className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-medium text-black transition hover:brightness-110"
          >
            Open calculator suite <ExternalLink size={13} />
          </Link>
        </motion.article>
      </div>

      {/* Lightbox Modal for Certificate Inspection */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedCert(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label={selectedCert.title}
          >
            <motion.div
              initial={{ scale: 0.93, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#0b0f0d] shadow-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-accent">{selectedCert.issuer.toUpperCase()}</p>
                  <h3 className="text-base font-semibold">{selectedCert.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  {selectedCert.pdfUrl && (
                    <a
                      href={selectedCert.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-black transition hover:brightness-110"
                    >
                      Open PDF <ExternalLink size={13} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedCert(null)}
                    aria-label="Close certificate preview"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/85 transition hover:bg-white/20"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
              <div className="max-h-[78vh] overflow-auto bg-black/60 p-4">
                <div className="relative mx-auto w-full">
                  <Image
                    src={selectedCert.image}
                    alt={selectedCert.title}
                    width={1400}
                    height={990}
                    className="mx-auto h-auto max-h-[72vh] w-auto rounded-xl object-contain"
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function Contact() {
  const { profile } = useSiteContent();

  return (
    <section id="contact" className="mx-auto max-w-6xl scroll-mt-28 px-5 pb-28">
      <motion.div
        {...rise}
        transition={{ duration: 0.6 }}
        className="rounded-4xl border border-white/10 bg-panel px-7 py-14 text-center sm:px-12"
      >
        <MessageSquare size={20} className="mx-auto text-accent" />
        <h2 className="mx-auto mt-5 max-w-md text-3xl font-semibold tracking-tight">Let&apos;s build something real.</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-mist">
          I don&apos;t publish a public email — the fastest way to reach me is GitHub, or grab the résumé for the full picture.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href={profile.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-black transition hover:brightness-110"
          >
            <Github size={15} /> GitHub · Crepify
          </a>
          <a
            href="/resume"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-6 py-3 text-sm text-white/85 transition hover:bg-white/[0.08]"
          >
            <FileText size={15} /> Résumé
          </a>
        </div>
      </motion.div>
      <footer className="flex flex-col items-center justify-between gap-3 pb-4 pt-10 text-xs text-white/35 sm:flex-row">
        <p>
          © {new Date().getFullYear()} {profile.name} · {profile.location}
        </p>
        <p className="font-mono text-[10px] tracking-[0.24em]">DESIGNED &amp; BUILT BY ARCHIT · EVERYTHING HERE IS REAL</p>
      </footer>
    </section>
  );
}
