"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, LayoutGrid, Award, FileText, Calculator, Lock, Terminal, Ear } from "lucide-react";
import { openTerminalPalette } from "./CommandPalette";
import {
  getEarCaseAudioEnabled,
  setEarCaseAudioEnabled,
  subscribeEarCaseAudio,
} from "@/lib/jarvis-sfx";
import { dispatchDeskCommand } from "@/lib/desk-events";

const items = [
  { label: "Home", href: "/#top", match: "/", icon: Home },
  { label: "Work", href: "/#work", icon: LayoutGrid },
  { label: "Certificates", href: "/#certificates", icon: Award },
  { label: "Résumé", href: "/resume", match: "/resume", icon: FileText },
  { label: "Marks & SGPA", href: "/tools", match: "/tools", icon: Calculator },
  { label: "Owner", href: "/owner", match: "/owner", icon: Lock },
];

export default function DockNav() {
  const pathname = usePathname();
  const [earOpen, setEarOpen] = useState(true);

  useEffect(() => {
    setEarOpen(getEarCaseAudioEnabled());
    return subscribeEarCaseAudio((enabled) => setEarOpen(enabled));
  }, []);

  const toggleEarCase = () => {
    const next = !getEarCaseAudioEnabled();
    setEarCaseAudioEnabled(next, true);
    setEarOpen(next);
    dispatchDeskCommand({ type: "set_earbuds_case", open: next });
  };

  return (
    <motion.header
      initial={{ y: -32, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
      className="fixed inset-x-0 top-4 z-50 flex justify-center px-3 print:hidden"
    >
      <nav
        aria-label="Primary"
        className="flex items-center gap-1 rounded-full border border-white/10 bg-black/65 px-2 py-2 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl"
      >
        <Link
          href="/"
          className="mr-1 hidden items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] tracking-[0.22em] text-white/90 sm:flex"
        >
          ARCHIT<span className="text-accent">·</span>SPACE
        </Link>
        {items.map(({ label, href, match, icon: Icon }) => {
          const isActive = match ? pathname === match : false;
          return (
            <Link
              key={label}
              href={href}
              className={`group flex items-center gap-2 rounded-full px-3 py-2 text-[13px] transition ${
                isActive
                  ? "bg-accent/15 font-medium text-accent"
                  : "text-white/65 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <Icon
                size={15}
                strokeWidth={1.8}
                className={isActive ? "text-accent" : "text-white/45 transition group-hover:text-accent"}
              />
              <span className="hidden md:inline">{label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          data-sfx="custom"
          onClick={toggleEarCase}
          aria-label={earOpen ? "Close Nothing Ear case & mute UI sound" : "Open Nothing Ear case & enable UI sound"}
          title={
            earOpen
              ? "Nothing Ear Open (UI SFX On) — click to close case & mute"
              : "Nothing Ear Closed (UI SFX Muted) — click to open case & unmute"
          }
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono text-[10.5px] transition ${
            earOpen
              ? "border-accent/35 bg-accent/10 text-accent hover:bg-accent/20"
              : "border-white/12 bg-white/[0.04] text-white/45 hover:text-white"
          }`}
        >
          <Ear size={12} />
          <span className="hidden lg:inline">{earOpen ? "SFX" : "MUTE"}</span>
        </button>

        <button
          type="button"
          onClick={openTerminalPalette}
          aria-label="Open Zsh Terminal Searcher (Ctrl+K)"
          title="Terminal Shell & Fuzzy Searcher (⌘K / Ctrl+K)"
          className="ml-0.5 inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1.5 font-mono text-[11px] text-white/80 transition hover:border-accent/45 hover:text-accent"
        >
          <Terminal size={12} className="text-accent" />
          <span>zsh · ⌘K</span>
        </button>
      </nav>
    </motion.header>
  );
}
