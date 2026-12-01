"use client";

import { useState } from "react";
import {
  BatteryCharging,
  CalendarClock,
  Droplets,
  Image as ImageIcon,
  Radio,
  Sprout,
  Volume2,
  Wifi,
} from "lucide-react";
import { getLiveScheduleStatus, SECTION_G_SLOTS } from "@/data/timetable";
import { playGlyphCascade, playGlyphChime } from "@/lib/jarvis-sfx";

type CropCase = {
  id: string;
  crop: string;
  disease: string;
  confidence: number;
  riskWindow: string;
  activeIngredient: string;
  mlPerAcre: number;
  mandiName: string;
  mandiFairInrPerQuintal: number;
  middlemanAvgInr: number;
  vernacularCue: string;
};

const CROP_CASES: CropCase[] = [
  {
    id: "tomato",
    crop: "Tomato (Arka Rakshak)",
    disease: "Early / Late Blight (Phytophthora)",
    confidence: 0.94,
    riskWindow: "72h RH > 84% · Pre-rot intervention window open",
    activeIngredient: "Mancozeb 75% WP / Cymoxanil Flow",
    mlPerAcre: 420,
    mandiName: "Kolar APMC",
    mandiFairInrPerQuintal: 2680,
    middlemanAvgInr: 1850,
    vernacularCue: "ಪ್ರತಿ 15L ಟ್ಯಾಂಕ್‌ಗೆ 2 ಮುಚ್ಚಳ ಮಿಶ್ರಣ ಮಾಡಿ (Kannada TTS ready)",
  },
  {
    id: "paddy",
    crop: "Paddy (Sona Masuri)",
    disease: "Brown Leaf Spot (Bipolaris oryzae)",
    confidence: 0.91,
    riskWindow: "48h Dew Alert · Spray before evening rainfall",
    activeIngredient: "Propiconazole 25% EC",
    mlPerAcre: 200,
    mandiName: "Yeshwanthpur APMC",
    mandiFairInrPerQuintal: 3420,
    middlemanAvgInr: 2590,
    vernacularCue: "15 लीटर टैंक में 1.5 ढक्कन मिलाएं (Hindi TTS ready)",
  },
  {
    id: "chilli",
    crop: "Byadagi Chilli",
    disease: "Leaf Curl Vector (Bemisia whitefly)",
    confidence: 0.89,
    riskWindow: "Dry spell vector surge · Check underside of top leaves",
    activeIngredient: "Neem Azadirachtin 10000 ppm",
    mlPerAcre: 360,
    mandiName: "Hubballi / BLR Mandi",
    mandiFairInrPerQuintal: 14800,
    middlemanAvgInr: 11200,
    vernacularCue: "15L தெளிப்பானுக்கு 2 மூடி கலக்கவும் (Tamil TTS ready)",
  },
];

const GLYPH_PADS = [
  { id: 0, label: "CAM C-RING", sub: "ZONE 01", zone: 0 },
  { id: 1, label: "DIAG SLASH", sub: "ZONE 02", zone: 1 },
  { id: 2, label: "COIL ARC", sub: "ZONE 03", zone: 2 },
  { id: 3, label: "SYNC BAR", sub: "ZONE 04", zone: 3 },
  { id: 4, label: "TALLY DOT", sub: "ZONE 05", zone: 4 },
  { id: 5, label: "HIGH CHIME", sub: "NOTE C6", zone: 0 },
  { id: 6, label: "FIFTH BELL", sub: "NOTE D6", zone: 2 },
  { id: 7, label: "FULL WAVE", sub: "ALL ZONES", zone: undefined },
];

type Props = {
  onTriggerGlyph: (zone?: number) => void;
  onBroadcastGlyph: () => void;
};

export default function NothingPhoneOS({ onTriggerGlyph, onBroadcastGlyph }: Props) {
  const [appTab, setAppTab] = useState<"agripulse" | "glyph" | "timetable" | "shot">("agripulse");
  const [cropIdx, setCropIdx] = useState(0);
  const [acres, setAcres] = useState(1.5);
  const [litZone, setLitZone] = useState<number | "all" | null>(null);

  const selectedCrop = CROP_CASES[cropIdx];
  // Practical bottle-cap dosage calculation from Crepify/AgripulseAI:
  // ~120L spray volume per acre => eight 15L knapsack tanks per acre; 1 cap ~= 15 mL
  const tanksNeeded = Math.max(1, Math.ceil((acres * 120) / 15));
  const totalMl = Math.round(acres * selectedCrop.mlPerAcre);
  const capsPerTank = Math.max(0.5, Math.round((totalMl / tanksNeeded / 15) * 2) / 2);

  const schedule = getLiveScheduleStatus("G1", new Date());
  const todayOrder = new Date().getDay() >= 1 && new Date().getDay() <= 5 ? new Date().getDay() : 1;
  const daySlots = SECTION_G_SLOTS.filter((s) => s.day === todayOrder && (!s.subBatch || s.subBatch === "G1"));

  const firePad = (padIdx: number, zone?: number) => {
    if (zone === undefined) {
      playGlyphCascade();
      setLitZone("all");
      onTriggerGlyph(undefined);
    } else {
      playGlyphChime(padIdx);
      setLitZone(zone);
      onTriggerGlyph(zone);
    }
    setTimeout(() => setLitZone(null), 550);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#080a09] text-white select-none">
      {/* Nothing OS Status Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#0b0e0d] px-4 pb-2 pt-3 font-mono text-[10px] tracking-[0.14em] text-white/80">
        <span>NOTHING OS 3.0</span>
        <span className="h-2.5 w-2.5 rounded-full border border-white/25 bg-black" />
        <span className="inline-flex items-center gap-1.5 text-accent">
          <Wifi size={11} /> 94% <BatteryCharging size={12} />
        </span>
      </div>

      {/* Active App Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3">
        {appTab === "agripulse" && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-accent/25 bg-accent/[0.07] p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] tracking-[0.2em] text-accent">
                  AGRIPULSE AI · YOLO26 WEBGPU
                </span>
                <span className="rounded-full bg-accent/20 px-2 py-0.5 font-mono text-[9px] text-accent">
                  OFFLINE PWA
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-white">Smallholder Leaf Triage &amp; Bottle-Cap Math</p>
            </div>

            {/* Crop Switcher */}
            <div className="flex gap-1.5">
              {CROP_CASES.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCropIdx(idx)}
                  className={`flex-1 rounded-xl border px-2 py-1.5 font-mono text-[9.5px] transition ${
                    cropIdx === idx
                      ? "border-accent bg-accent text-black font-bold"
                      : "border-white/10 bg-white/[0.04] text-white/65"
                  }`}
                >
                  {c.id.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Diagnosis Card */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white">{selectedCrop.crop}</span>
                <span className="font-mono text-[10px] text-accent">
                  {Math.round(selectedCrop.confidence * 100)}% CONF
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-amber-300">{selectedCrop.disease}</p>
              <p className="mt-1.5 font-mono text-[9.5px] leading-relaxed text-white/55">
                {selectedCrop.riskWindow}
              </p>
            </div>

            {/* Practical Bottle-Cap Dosage Calculator */}
            <div className="rounded-2xl border border-white/10 bg-black/50 p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] tracking-[0.15em] text-sky2">
                  <Droplets size={11} /> KNAPSACK BOTTLE-CAP MATH
                </span>
                <span className="font-mono text-[10px] text-white/75">{acres.toFixed(1)} acres</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={5}
                step={0.5}
                value={acres}
                onChange={(e) => setAcres(Number(e.target.value))}
                className="mt-2 h-1.5 w-full accent-[#63f2a6]"
              />
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-accent/25 bg-accent/10 p-2">
                  <div className="font-mono text-[8.5px] text-white/55">PER 15L SPRAYER</div>
                  <div className="mt-0.5 text-sm font-bold text-accent">{capsPerTank} Caps</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <div className="font-mono text-[8.5px] text-white/55">TOTAL TANKS</div>
                  <div className="mt-0.5 text-sm font-bold text-white">{tanksNeeded} × 15L</div>
                </div>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[10px] text-white/65">
                <Volume2 size={11} className="shrink-0 text-accent" />
                <span className="truncate">{selectedCrop.vernacularCue}</span>
              </p>
            </div>

            {/* APMC Mandi Fair Price Shield */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center justify-between font-mono text-[9px] text-white/45">
                <span>{selectedCrop.mandiName.toUpperCase()}</span>
                <span className="text-accent">FAIR MANDI SHIELD</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <div>
                  <span className="text-sm font-bold text-white">
                    ₹{selectedCrop.mandiFairInrPerQuintal.toLocaleString("en-IN")}
                  </span>
                  <span className="text-[10px] text-white/45"> / quintal</span>
                </div>
                <span className="font-mono text-[9.5px] text-emerald-300">
                  +₹{(selectedCrop.mandiFairInrPerQuintal - selectedCrop.middlemanAvgInr).toLocaleString("en-IN")} vs broker
                </span>
              </div>
            </div>
          </div>
        )}

        {appTab === "glyph" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/[0.04] p-3">
              <div>
                <p className="font-mono text-[9px] tracking-[0.22em] text-white/55">NOTHING GLYPH COMPOSER</p>
                <p className="mt-0.5 text-xs font-semibold">Live 3D LED Bus + Synth Pads</p>
              </div>
              {/* Mini Glyph visualizer */}
              <svg viewBox="0 0 60 110" className="h-12 w-7 shrink-0">
                <rect x="3" y="3" width="54" height="104" rx="10" fill="#111614" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <path
                  d="M14 34 C13 18 28 14 27 32"
                  fill="none"
                  stroke={litZone === "all" || litZone === 0 ? "#63f2a6" : "rgba(255,255,255,0.35)"}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <line
                  x1="40"
                  y1="16"
                  x2="48"
                  y2="28"
                  stroke={litZone === "all" || litZone === 1 ? "#63f2a6" : "rgba(255,255,255,0.35)"}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <circle
                  cx="30"
                  cy="55"
                  r="14"
                  fill="none"
                  stroke={litZone === "all" || litZone === 2 ? "#63f2a6" : "rgba(255,255,255,0.35)"}
                  strokeWidth="3.2"
                  strokeDasharray="34 10"
                />
                <line
                  x1="30"
                  y1="76"
                  x2="30"
                  y2="92"
                  stroke={litZone === "all" || litZone === 3 ? "#63f2a6" : "rgba(255,255,255,0.35)"}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <circle
                  cx="30"
                  cy="99"
                  r="2.4"
                  fill={litZone === "all" || litZone === 4 ? "#63f2a6" : "rgba(255,255,255,0.45)"}
                />
              </svg>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {GLYPH_PADS.map((pad) => (
                <button
                  key={pad.id}
                  type="button"
                  data-sfx="custom"
                  onClick={() => firePad(pad.id, pad.zone)}
                  className="group flex flex-col items-start rounded-2xl border border-white/12 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.08),transparent_65%)] p-3 text-left transition active:scale-95 hover:border-accent/55"
                >
                  <span className="font-mono text-[8.5px] tracking-[0.2em] text-white/40 group-hover:text-accent">
                    {pad.sub}
                  </span>
                  <span className="mt-1 font-mono text-[11px] font-bold tracking-[0.08em] text-white">
                    {pad.label}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              data-sfx="custom"
              onClick={() => {
                playGlyphCascade();
                onBroadcastGlyph();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ff2828] px-3 py-2.5 font-mono text-[10.5px] font-bold tracking-[0.16em] text-white transition hover:brightness-110"
            >
              <Radio size={13} /> PING ALL LIVE DESK VISITORS
            </button>
          </div>
        )}

        {appTab === "timetable" && (
          <div className="space-y-2.5">
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-3">
              <p className="font-mono text-[9px] tracking-[0.2em] text-accent">AMRITA BLR · SECTION G (G1)</p>
              {schedule.currentSlot ? (
                <div className="mt-1">
                  <p className="text-xs font-bold text-white">{schedule.currentSlot.courseTitle}</p>
                  <p className="font-mono text-[10px] text-white/60">
                    NOW · {schedule.currentSlot.room} ({schedule.currentSlot.start}–{schedule.currentSlot.end})
                  </p>
                </div>
              ) : (
                <div className="mt-1">
                  <p className="text-xs font-bold text-white">Next: {schedule.nextSlot.courseCode}</p>
                  <p className="font-mono text-[10px] text-white/60">
                    {schedule.nextSlot.dayName} {schedule.nextSlot.start} · {schedule.nextSlot.room}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              {daySlots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2"
                >
                  <div>
                    <div className="font-mono text-[10px] font-semibold text-white">{slot.courseCode}</div>
                    <div className="text-[10px] text-white/55">{slot.room}</div>
                  </div>
                  <span className="font-mono text-[9.5px] text-accent">
                    {slot.start}–{slot.end}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {appTab === "shot" && (
          <div className="overflow-hidden rounded-2xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/screens/agripulse-portrait.jpg"
              alt="Original AgriPulse mobile screenshot"
              className="w-full"
            />
          </div>
        )}
      </div>

      {/* Nothing OS Bottom App Dock */}
      <div className="grid grid-cols-4 gap-1 border-t border-white/10 bg-[#0b0e0d] px-2 py-2">
        {[
          { id: "agripulse", label: "AgriAI", icon: Sprout },
          { id: "glyph", label: "Glyph", icon: Radio },
          { id: "timetable", label: "Class", icon: CalendarClock },
          { id: "shot", label: "Shot", icon: ImageIcon },
        ].map(({ id, label, icon: Icon }) => {
          const selected = appTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setAppTab(id as typeof appTab)}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 font-mono text-[9px] transition ${
                selected ? "bg-white text-black font-bold" : "text-white/55 hover:text-white"
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
