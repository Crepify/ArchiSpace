"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls } from "@react-three/drei";
import { RoundedBox } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import {
  CAMERA_PRESETS,
  PRINT_JOBS,
  type CameraPreset,
  type PrintModelId,
  type WindowWeather,
} from "@/lib/desk-events";

export type DeskElement = "laptop" | "phone" | "earbuds" | "printer" | "monitor" | "lamp";

export const SITES: Array<{
  title: string;
  url: string;
  href: string;
  img: string;
  internalLab?: boolean;
}> = [
  { title: "CivicEye", url: "civiceye.co.in", href: "https://civiceye.co.in", img: "/screens/civiceye-site.jpg" },
  { title: "ArchiSpace", url: "architspace.vercel.app", href: "https://architspace.vercel.app", img: "/screens/archispace-new.jpg" },
  { title: "MetrikAI", url: "metrik-steel.vercel.app", href: "https://metrik-steel.vercel.app", img: "/screens/metrik-site.jpg" },
  {
    title: "ML Training Lab",
    url: "github.com/Crepify/prostate-mil-project",
    href: "https://github.com/Crepify/prostate-mil-project",
    img: "/screens/archispace-new.jpg",
    internalLab: true,
  },
];

export type GlyphSignal = {
  seq: number;
  zone?: number; // undefined = full 5-zone cascade wave
};

type Props = {
  active: DeskElement | null;
  siteIdx: number;
  flipped: boolean;
  caseOpen: boolean;
  printing: boolean;
  printModel: PrintModelId;
  archiveMode: boolean;
  lampOn: boolean;
  pomodoroLabel?: string | null;
  cameraPreset: CameraPreset;
  cameraTriggerSeq: number;
  weather: WindowWeather;
  glyphSignal: GlyphSignal;
  onSelect: (el: DeskElement) => void;
  onHover: (el: DeskElement | null) => void;
};

const MAT = {
  chassis: new THREE.MeshStandardMaterial({ color: "#101312", roughness: 0.45, metalness: 0.55 }),
  dark: new THREE.MeshStandardMaterial({ color: "#0a0c0b", roughness: 0.6, metalness: 0.3 }),
  desk: new THREE.MeshStandardMaterial({ color: "#0d100e", roughness: 0.85, metalness: 0.1 }),
  white: new THREE.MeshStandardMaterial({ color: "#eef2ef", roughness: 0.28, metalness: 0.06 }),
  beam: new THREE.MeshStandardMaterial({ color: "#2c362f", roughness: 0.38, metalness: 0.7 }),
  windowFrame: new THREE.MeshStandardMaterial({ color: "#151b18", roughness: 0.5, metalness: 0.55 }),
};

/**
 * Helper: Smooth 2D rounded rectangle THREE.Shape centered at [0, 0]
 */
function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(r, w / 2, h / 2);
  s.moveTo(x + radius, y);
  s.lineTo(x + w - radius, y);
  s.quadraticCurveTo(x + w, y, x + w, y + radius);
  s.lineTo(x + w, y + h - radius);
  s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  s.lineTo(x + radius, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function createRoundedRectPath(w: number, h: number, r: number): THREE.Path {
  const p = new THREE.Path();
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(r, w / 2, h / 2);
  p.moveTo(x + radius, y);
  p.lineTo(x + w - radius, y);
  p.quadraticCurveTo(x + w, y, x + w, y + radius);
  p.lineTo(x + w, y + h - radius);
  p.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  p.lineTo(x + radius, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - radius);
  p.lineTo(x, y + radius);
  p.quadraticCurveTo(x, y, x + radius, y);
  return p;
}

function Label({ pos, children }: { pos: [number, number, number]; children: React.ReactNode }) {
  return (
    <Html position={pos} center distanceFactor={9} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <span className="whitespace-nowrap rounded-full border border-white/10 bg-black/70 px-2.5 py-0.5 font-mono text-[8px] tracking-[0.18em] text-white/80 backdrop-blur-md">
        {children}
      </span>
    </Html>
  );
}

/* ---------------------------------- Laptop --------------------------------- */

function useScreenTexture(site: (typeof SITES)[number]) {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext("2d")!;
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 4;
    const img = new Image();
    img.src = site.img;
    img.onload = () => {
      ctx.fillStyle = "#0b0f0d";
      ctx.fillRect(0, 0, 1024, 640);

      // Windows 11 top tab strip
      ctx.fillStyle = "#0d1210";
      ctx.fillRect(0, 0, 1024, 34);

      ctx.fillStyle = "#19221e";
      ctx.beginPath();
      ctx.roundRect(12, 6, 236, 28, [8, 8, 0, 0]);
      ctx.fill();
      ctx.fillStyle = "#63f2a6";
      ctx.beginPath();
      ctx.arc(28, 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e4efe9";
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.fillText(site.title, 42, 24);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(226, 16); ctx.lineTo(234, 24);
      ctx.moveTo(234, 16); ctx.lineTo(226, 24);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.beginPath();
      ctx.moveTo(262, 15); ctx.lineTo(262, 25);
      ctx.moveTo(257, 20); ctx.lineTo(267, 20);
      ctx.stroke();

      // Windows 11 caption controls
      ctx.strokeStyle = "rgba(225,235,230,0.75)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(904, 18); ctx.lineTo(916, 18);
      ctx.stroke();
      ctx.strokeRect(946, 12, 11, 11);
      ctx.beginPath();
      ctx.moveTo(988, 12); ctx.lineTo(999, 23);
      ctx.moveTo(999, 12); ctx.lineTo(988, 23);
      ctx.stroke();

      // URL toolbar
      ctx.fillStyle = "#19221e";
      ctx.fillRect(0, 34, 1024, 34);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "14px system-ui, sans-serif";
      ctx.fillText("←   →   ↻", 18, 56);

      ctx.fillStyle = "#101614";
      ctx.beginPath();
      ctx.roundRect(108, 39, 780, 24, 12);
      ctx.fill();
      ctx.fillStyle = "#63f2a6";
      ctx.font = "12px ui-monospace, monospace";
      ctx.fillText("https://", 124, 55);
      ctx.fillStyle = "#cde0d5";
      ctx.fillText(site.url, 182, 55);

      const area = { x: 0, y: 68, w: 1024, h: 532 };
      if (site.internalLab) {
        ctx.fillStyle = "#070c0a";
        ctx.fillRect(area.x, area.y, area.w, area.h);

        ctx.fillStyle = "#0f1915";
        ctx.beginPath();
        ctx.roundRect(28, 90, 968, 76, 14);
        ctx.fill();
        ctx.strokeStyle = "rgba(99,242,166,0.35)";
        ctx.stroke();

        ctx.fillStyle = "#63f2a6";
        ctx.font = "700 12px ui-monospace, monospace";
        ctx.fillText("PYTORCH 2.0 · WEAKLY SUPERVISED MIL · PANDA 420-SLIDE SUBSET", 48, 118);
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 22px system-ui, sans-serif";
        ctx.fillText("From Patches to Prognosis — Gated ABMIL & CLAM-SB", 48, 148);

        const kpis = [
          ["TEST QWK (3 SEEDS)", "0.728 ± 0.013"],
          ["BEST SEED QWK", "0.740 (Ep 41)"],
          ["BAG CAPACITY", "4,096 Tiles"],
          ["FEATURE DIM", "1024-d ResNet50"],
        ];
        kpis.forEach(([k, v], idx) => {
          const kx = 28 + idx * 246;
          ctx.fillStyle = "#0c1310";
          ctx.beginPath();
          ctx.roundRect(kx, 182, 230, 74, 12);
          ctx.fill();
          ctx.fillStyle = "#7dd3fc";
          ctx.font = "600 11px ui-monospace, monospace";
          ctx.fillText(k, kx + 16, 206);
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 20px ui-monospace, monospace";
          ctx.fillText(v, kx + 16, 238);
        });

        ctx.fillStyle = "#0a100e";
        ctx.beginPath();
        ctx.roundRect(28, 274, 520, 300, 14);
        ctx.fill();
        ctx.fillStyle = "#63f2a6";
        ctx.font = "700 12px ui-monospace, monospace";
        ctx.fillText("TRAINING LOSS (CYAN) VS VAL QWK (MINT) · 50 EPOCHS", 48, 302);

        ctx.strokeStyle = "#56ccf2";
        ctx.lineWidth = 3;
        ctx.beginPath();
        [1.79, 1.74, 1.66, 1.59, 1.55, 1.5, 1.47, 1.45, 1.44].forEach((val, idx) => {
          const px = 52 + idx * 58;
          const py = 330 + ((1.8 - val) / 0.4) * 210;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        ctx.strokeStyle = "#63f2a6";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        [0.22, 0.34, 0.41, 0.46, 0.51, 0.54, 0.57, 0.597, 0.591].forEach((val, idx) => {
          const px = 52 + idx * 58;
          const py = 545 - (val / 0.65) * 205;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        ctx.fillStyle = "#0a100e";
        ctx.beginPath();
        ctx.roundRect(568, 274, 428, 300, 14);
        ctx.fill();
        ctx.fillStyle = "#63f2a6";
        ctx.font = "700 12px ui-monospace, monospace";
        ctx.fillText("WHOLE-SLIDE PATCH ATTENTION HEATMAP", 588, 302);

        const sample = [0, 1, 2, 2, 1, 0, 1, 2, 3, 4, 3, 1, 1, 3, 4, 4, 3, 2, 0, 2, 3, 4, 2, 1];
        sample.forEach((lv, i) => {
          const col = i % 6;
          const row = Math.floor(i / 6);
          ctx.fillStyle =
            lv === 0
              ? "rgba(255,255,255,0.04)"
              : lv === 1
                ? "rgba(120,165,150,0.3)"
                : lv === 2
                  ? "rgba(86,204,242,0.45)"
                  : lv === 3
                    ? "rgba(250,180,60,0.72)"
                    : "rgba(255,72,92,0.9)";
          ctx.beginPath();
          ctx.roundRect(592 + col * 64, 326 + row * 56, 54, 46, 8);
          ctx.fill();
        });
      } else {
        const scale = Math.max(area.w / img.width, area.h / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(area.x, area.y, area.w, area.h);
        ctx.clip();
        ctx.drawImage(img, area.x + (area.w - w) / 2, area.y, w, h);
        ctx.restore();
      }

      // Windows 11 taskbar
      ctx.fillStyle = "rgba(10,13,12,0.95)";
      ctx.fillRect(0, 600, 1024, 40);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(0, 600, 1024, 1);

      const cx = 486;
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - 11, 610, 9, 9);
      ctx.fillRect(cx + 1, 610, 9, 9);
      ctx.fillRect(cx - 11, 622, 9, 9);
      ctx.fillRect(cx + 1, 622, 9, 9);

      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.beginPath();
      ctx.roundRect(cx + 22, 611, 56, 18, 9);
      ctx.fill();

      ctx.fillStyle = "#63f2a6";
      ctx.beginPath();
      ctx.arc(cx + 98, 619, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx + 93, 632, 10, 3);

      ctx.fillStyle = "rgba(230,240,235,0.7)";
      ctx.font = "11px ui-monospace, monospace";
      ctx.fillText("ENG  ·  21:45", 922, 624);

      t.needsUpdate = true;
      setTex(t);
    };
    return () => {
      t.dispose();
    };
  }, [site]);
  return tex;
}

function useKeyboardTexture() {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 224;
    const t = new THREE.CanvasTexture(canvas);
    t.userData.canvas = canvas;
    return t;
  }, []);
  useEffect(() => {
    const canvas = tex.userData.canvas as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    let hue = 140;
    const draw = () => {
      hue = (hue + 14) % 360;
      ctx.fillStyle = "#070908";
      ctx.fillRect(0, 0, 512, 224);
      const kw = 30;
      const kh = 30;
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 15; c++) {
          ctx.fillStyle = `hsl(${(hue + c * 16 + r * 8) % 360} 85% 58%)`;
          ctx.beginPath();
          ctx.roundRect(10 + c * (kw + 3), 10 + r * (kh + 5), kw, kh, 5);
          ctx.fill();
        }
      }
      ctx.fillStyle = `hsl(${hue} 85% 60%)`;
      ctx.beginPath();
      ctx.roundRect(140, 196, 230, 18, 6);
      ctx.fill();
      tex.needsUpdate = true;
    };
    draw();
    const id = setInterval(draw, 220);
    return () => clearInterval(id);
  }, [tex]);
  return tex;
}

function Laptop({
  active,
  siteIdx,
  onSelect,
  onHover,
}: {
  active: Props["active"];
  siteIdx: number;
  onSelect: Props["onSelect"];
  onHover: Props["onHover"];
}) {
  const texA = useScreenTexture(SITES[0]);
  const texB = useScreenTexture(SITES[1]);
  const texC = useScreenTexture(SITES[2]);
  const texD = useScreenTexture(SITES[3]);
  const textures = [texA, texB, texC, texD];
  const keyboard = useKeyboardTexture();
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 5);
    mats.current.forEach((m, i) => {
      if (m) m.opacity += ((siteIdx === i ? 1 : 0) - m.opacity) * k;
    });
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("laptop");
  };

  return (
    <group position={[-1.5, 0, 0.15]} rotation={[0, 0.3, 0]}>
      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("laptop");
        }}
        onPointerOut={() => onHover(null)}
      >
        <RoundedBox args={[3.3, 0.16, 2.2]} radius={0.05} material={MAT.chassis} position={[0, 0.08, 0]} castShadow receiveShadow />
        <mesh position={[0, 0.165, -0.42]}>
          <boxGeometry args={[2.95, 0.012, 1.05]} />
          <meshBasicMaterial map={keyboard} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.162, 0.62]}>
          <boxGeometry args={[1.15, 0.012, 0.62]} />
          <meshStandardMaterial color="#141816" roughness={0.35} metalness={0.4} />
        </mesh>
        <group position={[0, 0.14, -1.08]} rotation={[-0.24, 0, 0]}>
          <RoundedBox args={[3.3, 2.15, 0.09]} radius={0.04} material={MAT.dark} position={[0, 1.05, 0]} castShadow />
          {textures.map(
            (tex, i) =>
              tex && (
                <mesh key={SITES[i].title} position={[0, 1.05, 0.052 + i * 0.002]}>
                  <planeGeometry args={[3.08, 1.93]} />
                  <meshBasicMaterial
                    ref={(m) => {
                      mats.current[i] = m;
                    }}
                    map={tex}
                    transparent
                    toneMapped={false}
                  />
                </mesh>
              ),
          )}
          <pointLight position={[0, 1.05, 0.65]} intensity={2.2} distance={3.4} color="#bfffdc" />
        </group>
      </group>
      {active === "laptop" && <Label pos={[0, 2.7, 0]}>HP OMEN 16 · WINDOWS 11 · CLICK TO MAXIMIZE</Label>}
    </group>
  );
}

/* --------------- High-Detail Industrial Nothing Phone (2) ------------------ */

function useNothingFrontTexture() {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 540;
    canvas.height = 1140;
    const ctx = canvas.getContext("2d")!;
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 4;

    const img = new Image();
    img.src = "/screens/agripulse-portrait.jpg";
    img.onload = () => {
      ctx.clearRect(0, 0, 540, 1140);

      // Rounded OLED active clip
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(14, 14, 512, 1112, 68);
      ctx.clip();

      //Nothing OS top status bar + AgriPulse live preview
      ctx.fillStyle = "#080c0a";
      ctx.fillRect(0, 0, 540, 1140);

      const scale = Math.max(512 / img.width, 1044 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, 14 + (512 - dw) / 2, 62, dw, dh);

      // Top Nothing OS translucent status header
      const grad = ctx.createLinearGradient(0, 14, 0, 86);
      grad.addColorStop(0, "rgba(6,10,8,0.92)");
      grad.addColorStop(1, "rgba(6,10,8,0.15)");
      ctx.fillStyle = grad;
      ctx.fillRect(14, 14, 512, 72);

      ctx.fillStyle = "#eef6f1";
      ctx.font = "700 20px ui-monospace, monospace";
      ctx.fillText("21:45", 48, 52);
      ctx.fillStyle = "#63f2a6";
      ctx.font = "700 16px ui-monospace, monospace";
      ctx.fillText("5G · 94%", 392, 52);

      // Bottom Nothing OS gesture pill
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.roundRect(195, 1104, 150, 8, 4);
      ctx.fill();

      ctx.restore();

      // Ultra-clean inner OLED border
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(14, 14, 512, 1112, 68);
      ctx.stroke();

      t.needsUpdate = true;
      setTex(t);
    };

    return () => t.dispose();
  }, []);
  return tex;
}

function Phone({
  active,
  flipped,
  glyphSignal,
  onSelect,
  onHover,
}: {
  active: Props["active"];
  flipped: boolean;
  glyphSignal: GlyphSignal;
  onSelect: Props["onSelect"];
  onHover: Props["onHover"];
}) {
  const frontTex = useNothingFrontTexture();
  const flipGroup = useRef<THREE.Group>(null);
  const glyphMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const glyphLight = useRef<THREE.PointLight>(null);
  const pulseTimer = useRef<{ active: boolean; t: number; zone?: number }>({ active: false, t: 99 });
  const prevSeq = useRef(glyphSignal.seq);

  useEffect(() => {
    if (glyphSignal.seq !== prevSeq.current) {
      prevSeq.current = glyphSignal.seq;
      pulseTimer.current = { active: true, t: 0, zone: glyphSignal.zone };
    }
  }, [glyphSignal]);

  // Precision CAD geometries for Nothing Phone (2)
  const { frameGeo, screenPlaneGeo, backGlassGeo, glyphCurves } = useMemo(() => {
    // 1. Machined aluminum mid-frame with smooth rounded corners
    const outerShape = createRoundedRectShape(0.98, 2.08, 0.145);
    const frame = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.096,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 5,
      curveSegments: 24,
    });
    frame.center();

    // 2. Front screen rounded shape
    const scrShape = createRoundedRectShape(0.91, 1.99, 0.12);
    const scrGeo = new THREE.ShapeGeometry(scrShape, 20);
    // Normalize UVs 0..1 across [-0.455..0.455] x [-0.995..0.995]
    const pos = scrGeo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + 0.455) / 0.91;
      uvs[i * 2 + 1] = (pos.getY(i) + 0.995) / 1.99;
    }
    scrGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    // 3. Sculpted Gorilla Glass clear backplate
    const glassShape = createRoundedRectShape(0.935, 2.015, 0.13);
    const backGlass = new THREE.ExtrudeGeometry(glassShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 24,
    });
    backGlass.center();

    // 4. Five authentic 3D frosted Glyph LED lightguide tubes (in back-face local coords)
    const makeTube = (pts: [number, number][], r = 0.016) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
      return new THREE.TubeGeometry(curve, 28, r, 10, false);
    };

    // Zone 0: Camera island wrap-around C-hook (top-left of back)
    const z0 = makeTube([
      [-0.34, 0.46],
      [-0.36, 0.72],
      [-0.27, 0.88],
      [-0.12, 0.88],
      [-0.06, 0.74],
      [-0.08, 0.48],
    ], 0.015);

    // Zone 1: Top-right Nothing diagonal accent slash
    const z1 = makeTube([
      [0.18, 0.88],
      [0.29, 0.78],
      [0.36, 0.62],
    ], 0.015);

    // Zone 2: Central wireless-coil segmented C-Glyph arc (two sweeping arcs)
    const z2a = makeTube(
      Array.from({ length: 16 }, (_, idx) => {
        const a = 0.35 + (idx / 15) * 2.35;
        return [Math.cos(a) * 0.285, 0.02 + Math.sin(a) * 0.285] as [number, number];
      }),
      0.016,
    );
    const z2b = makeTube(
      Array.from({ length: 16 }, (_, idx) => {
        const a = 3.45 + (idx / 15) * 2.25;
        return [Math.cos(a) * 0.285, 0.02 + Math.sin(a) * 0.285] as [number, number];
      }),
      0.016,
    );

    // Zone 3: Bottom charging progress vertical bar
    const z3 = makeTube([
      [0, -0.42],
      [0, -0.75],
    ], 0.016);

    return {
      frameGeo: frame,
      screenPlaneGeo: scrGeo,
      backGlassGeo: backGlass,
      glyphCurves: { z0, z1, z2a, z2b, z3 },
    };
  }, []);

  const titaniumMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#222826",
        roughness: 0.28,
        metalness: 0.82,
      }),
    [],
  );

  const clearBackGlassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#e6f2ec",
        roughness: 0.06,
        metalness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    [],
  );

  useFrame((state, dt) => {
    if (flipGroup.current) {
      const target = flipped ? Math.PI : 0;
      flipGroup.current.rotation.y = THREE.MathUtils.damp(flipGroup.current.rotation.y, target, 5.5, dt);
    }

    let totalBoost = 0;
    if (pulseTimer.current.active) {
      pulseTimer.current.t += dt;
      if (pulseTimer.current.t > 1.35) {
        pulseTimer.current.active = false;
      }
    }

    const elapsed = state.clock.elapsedTime;
    for (let i = 0; i < 5; i++) {
      const m = glyphMats.current[i];
      if (!m) continue;
      let intensity = 1.15 + Math.sin(elapsed * 2.2 + i * 0.7) * 0.35;

      if (pulseTimer.current.active) {
        const pt = pulseTimer.current.t;
        const targetZone = pulseTimer.current.zone;
        if (targetZone === undefined) {
          // Cascading wave across zones 0..4
          const dist = Math.abs(pt * 5.2 - i);
          const wave = Math.max(0, 1 - dist * 0.95);
          intensity += wave * 3.8;
        } else if (targetZone % 5 === i) {
          const decay = Math.max(0, 1 - pt / 0.85);
          intensity += decay * 4.0;
        }
      }

      m.emissiveIntensity = intensity;
      totalBoost += intensity;
    }

    if (glyphLight.current) {
      glyphLight.current.intensity = flipped ? Math.min(4.2, totalBoost * 0.34) : 0.35;
    }
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("phone");
  };

  return (
    <group position={[1.55, 0, 0.72]} rotation={[0, -0.42, 0]}>
      {/* Minimalist machined aluminum desk dock cradling the Nothing Phone */}
      <group position={[0, 0, -0.06]}>
        <RoundedBox args={[0.72, 0.05, 0.62]} radius={0.02} position={[0, 0.025, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial color="#151918" roughness={0.38} metalness={0.72} />
        </RoundedBox>
        <mesh position={[0, 0.22, -0.1]} rotation={[-0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.38, 0.42, 0.055]} />
          <meshStandardMaterial color="#1d2321" roughness={0.32} metalness={0.78} />
        </mesh>
      </group>

      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("phone");
        }}
        onPointerOut={() => onHover(null)}
      >
        <group ref={flipGroup} position={[0, 1.12, 0]} rotation={[-0.1, 0, 0]}>
          {/* CNC Machined Titanium-Aluminum Mid-Frame */}
          <mesh geometry={frameGeo} material={titaniumMat} castShadow receiveShadow />

          {/* Tactile Side Hardware: Left Volume +/- & Right Power Button */}
          <RoundedBox args={[0.024, 0.17, 0.036]} radius={0.008} position={[-0.502, 0.36, 0]} material={titaniumMat} />
          <RoundedBox args={[0.024, 0.17, 0.036]} radius={0.008} position={[-0.502, 0.14, 0]} material={titaniumMat} />
          <RoundedBox args={[0.026, 0.22, 0.038]} radius={0.009} position={[0.503, 0.26, 0]}>
            <meshStandardMaterial color="#2f3734" roughness={0.25} metalness={0.85} />
          </RoundedBox>

          {/* Bottom USB-C Port & Speaker Perforations */}
          <mesh position={[0, -1.052, 0]}>
            <boxGeometry args={[0.15, 0.012, 0.042]} />
            <meshStandardMaterial color="#080a09" roughness={0.3} metalness={0.8} />
          </mesh>
          {[-0.26, -0.21, -0.16, 0.16, 0.21, 0.26].map((sx) => (
            <mesh key={sx} position={[sx, -1.052, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.012, 10]} />
              <meshBasicMaterial color="#070908" />
            </mesh>
          ))}

          {/* ==================== FRONT DISPLAY ASSEMBLY ==================== */}
          <group position={[0, 0, 0.063]}>
            {/* Deep OLED bezel surround */}
            <mesh geometry={screenPlaneGeo}>
              <meshBasicMaterial color="#050706" />
            </mesh>
            {/* Active Nothing OS / AgriPulse OLED viewport */}
            {frontTex && (
              <mesh geometry={screenPlaneGeo} position={[0, 0, 0.002]}>
                <meshBasicMaterial map={frontTex} transparent toneMapped={false} />
              </mesh>
            )}
            {/* Center punch-hole selfie camera + sapphire glint */}
            <mesh position={[0, 0.9, 0.004]}>
              <circleGeometry args={[0.026, 24]} />
              <meshBasicMaterial color="#040505" />
            </mesh>
            <mesh position={[0, 0.9, 0.005]}>
              <circleGeometry args={[0.012, 20]} />
              <meshStandardMaterial color="#0e2238" emissive="#2563eb" emissiveIntensity={0.65} roughness={0.1} />
            </mesh>
            {/* Top micro-slit earpiece */}
            <mesh position={[0, 0.985, 0.004]}>
              <planeGeometry args={[0.16, 0.01]} />
              <meshBasicMaterial color="#151a18" />
            </mesh>
          </group>

          {/* ================ TRANSPARENT NOTHING GLYPH BACK ================ */}
          <group position={[0, 0, -0.056]} rotation={[0, Math.PI, 0]}>
            {/* Recessed multi-layer industrial substrate */}
            <mesh geometry={screenPlaneGeo} position={[0, 0, -0.004]}>
              <meshStandardMaterial color="#181d1b" roughness={0.62} metalness={0.28} />
            </mesh>

            {/* Sculpted Nothing Mid-Plate Shrouds (two-tone warm technical grey & graphite) */}
            <RoundedBox args={[0.78, 0.54, 0.012]} radius={0.04} position={[0, -0.64, 0.003]}>
              <meshStandardMaterial color="#252c29" roughness={0.48} metalness={0.24} />
            </RoundedBox>
            <RoundedBox args={[0.36, 0.42, 0.014]} radius={0.04} position={[0.2, 0.62, 0.003]}>
              <meshStandardMaterial color="#2b3330" roughness={0.44} metalness={0.28} />
            </RoundedBox>

            {/* Copper-graphite multi-turn wireless charging coil + FPC ribbon flex */}
            <group position={[0, 0.02, 0.005]}>
              {[0.08, 0.115, 0.15, 0.185, 0.215].map((r, idx) => (
                <mesh key={r} position={[0, 0, idx * 0.0004]}>
                  <ringGeometry args={[r - 0.011, r, 40]} />
                  <meshStandardMaterial
                    color={idx % 2 === 0 ? "#2e3633" : "#49544f"}
                    roughness={0.35}
                    metalness={0.68}
                  />
                </mesh>
              ))}
              {/* Central ferrite alignment pad */}
              <mesh position={[0, 0, 0.002]}>
                <circleGeometry args={[0.055, 28]} />
                <meshStandardMaterial color="#161a18" roughness={0.5} metalness={0.4} />
              </mesh>
              {/* Ribbon flex bridge running down to lower daughterboard */}
              <mesh position={[0.08, -0.28, 0.001]}>
                <planeGeometry args={[0.075, 0.34]} />
                <meshStandardMaterial color="#c88d55" roughness={0.32} metalness={0.78} />
              </mesh>
            </group>

            {/* Stepped Dual-Lens Nothing Camera Island (50MP Wide + 50MP Ultra-Wide) */}
            <group position={[-0.21, 0.67, 0.012]}>
              <RoundedBox args={[0.26, 0.46, 0.022]} radius={0.11}>
                <meshStandardMaterial color="#2a312e" roughness={0.32} metalness={0.62} />
              </RoundedBox>
              {[0.105, -0.105].map((ly) => (
                <group key={ly} position={[0, ly, 0.016]}>
                  {/* CNC machined outer metallic lens ring */}
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.096, 0.102, 0.024, 32]} />
                    <meshStandardMaterial color="#9aa6a0" roughness={0.22} metalness={0.88} />
                  </mesh>
                  {/* Stepped dark inner lens barrel */}
                  <mesh position={[0, 0, 0.013]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.078, 0.078, 0.008, 28]} />
                    <meshStandardMaterial color="#0b0e0d" roughness={0.35} metalness={0.5} />
                  </mesh>
                  {/* Multi-coated sapphire optical element */}
                  <mesh position={[0, 0, 0.018]}>
                    <circleGeometry args={[0.052, 28]} />
                    <meshStandardMaterial
                      color="#081526"
                      emissive="#1d4ed8"
                      emissiveIntensity={0.55}
                      roughness={0.08}
                      metalness={0.6}
                    />
                  </mesh>
                  {/* Inner aperture ring */}
                  <mesh position={[0, 0, 0.019]}>
                    <ringGeometry args={[0.022, 0.028, 24]} />
                    <meshBasicMaterial color="#3b82f6" />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Iconic Red Recording Tally Indicator + Dual-Tone LED Flash */}
            <mesh position={[0.29, 0.52, 0.014]}>
              <circleGeometry args={[0.022, 20]} />
              <meshBasicMaterial color="#ff2a2a" />
            </mesh>
            <mesh position={[0.04, 0.76, 0.014]}>
              <ringGeometry args={[0.018, 0.032, 20]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.35} roughness={0.2} />
            </mesh>

            {/* Exposed Metallic Micro-Torx Screws around perimeter */}
            {[
              [-0.36, 0.91],
              [0.36, 0.91],
              [-0.37, -0.36],
              [0.37, -0.36],
              [-0.35, -0.88],
              [0.35, -0.88],
            ].map(([sx, sy], idx) => (
              <mesh key={idx} position={[sx, sy, 0.012]}>
                <ringGeometry args={[0.006, 0.016, 16]} />
                <meshStandardMaterial color="#9aa7a0" metalness={0.9} roughness={0.22} />
              </mesh>
            ))}

            {/* =============== 5 ADDRESSABLE 3D GLYPH LED ZONES =============== */}
            <group position={[0, 0, 0.014]}>
              {/* Zone 0: Camera C-Glyph */}
              <mesh geometry={glyphCurves.z0}>
                <meshStandardMaterial
                  ref={(m) => {
                    glyphMats.current[0] = m;
                  }}
                  color="#eef7f2"
                  emissive="#f4fff9"
                  emissiveIntensity={1.4}
                  roughness={0.18}
                />
              </mesh>
              {/* Zone 1: Top-right diagonal slash */}
              <mesh geometry={glyphCurves.z1}>
                <meshStandardMaterial
                  ref={(m) => {
                    glyphMats.current[1] = m;
                  }}
                  color="#eef7f2"
                  emissive="#f4fff9"
                  emissiveIntensity={1.4}
                  roughness={0.18}
                />
              </mesh>
              {/* Zone 2: Central coil sweeping arcs */}
              <group>
                <mesh geometry={glyphCurves.z2a}>
                  <meshStandardMaterial
                    ref={(m) => {
                      glyphMats.current[2] = m;
                    }}
                    color="#eef7f2"
                    emissive="#f4fff9"
                    emissiveIntensity={1.4}
                    roughness={0.18}
                  />
                </mesh>
                <mesh geometry={glyphCurves.z2b}>
                  <meshStandardMaterial
                    color="#eef7f2"
                    emissive="#f4fff9"
                    emissiveIntensity={1.4}
                    roughness={0.18}
                  />
                </mesh>
              </group>
              {/* Zone 3: Bottom charging bar */}
              <mesh geometry={glyphCurves.z3}>
                <meshStandardMaterial
                  ref={(m) => {
                    glyphMats.current[3] = m;
                  }}
                  color="#eef7f2"
                  emissive="#f4fff9"
                  emissiveIntensity={1.4}
                  roughness={0.18}
                />
              </mesh>
              {/* Zone 4: Bottom exclamation dot */}
              <mesh position={[0, -0.84, 0]}>
                <sphereGeometry args={[0.022, 18, 18]} />
                <meshStandardMaterial
                  ref={(m) => {
                    glyphMats.current[4] = m;
                  }}
                  color="#eef7f2"
                  emissive="#f4fff9"
                  emissiveIntensity={1.4}
                  roughness={0.18}
                />
              </mesh>
            </group>

            {/* Crystal-Clear Sculpted Gorilla Glass Backplate */}
            <mesh geometry={backGlassGeo} material={clearBackGlassMat} position={[0, 0, 0.026]} renderOrder={3} />

            {/* Live Glyph illumination spill */}
            <pointLight ref={glyphLight} position={[0, 0, 0.38]} intensity={0.4} distance={2.2} color="#eafff4" />
          </group>
        </group>
      </group>
      {active === "phone" && (
        <Label pos={[0, 2.46, 0]}>NOTHING PHONE (2) · NOTHING OS &amp; GLYPH · CLICK TO OPEN</Label>
      )}
    </group>
  );
}

/* ---------- High-Detail Industrial Nothing Ear (2024) + Audio Gate --------- */

function Earbuds({
  active,
  caseOpen,
  onSelect,
  onHover,
}: {
  active: Props["active"];
  caseOpen: boolean;
  onSelect: Props["onSelect"];
  onHover: Props["onHover"];
}) {
  const lid = useRef<THREE.Group>(null);
  const buds = useRef<THREE.Group>(null);
  const led = useRef<THREE.MeshBasicMaterial>(null);

  // Smooth CAD squircle geometries for Nothing Ear (2024)
  const { baseGeo, deckGeo, lidRoofGeo, lidSkirtGeo } = useMemo(() => {
    const outer = createRoundedRectShape(0.88, 0.88, 0.22);
    const base = new THREE.ExtrudeGeometry(outer, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 5,
      curveSegments: 28,
    });
    base.rotateX(-Math.PI / 2);

    const innerShape = createRoundedRectShape(0.79, 0.79, 0.185);
    const deck = new THREE.ExtrudeGeometry(innerShape, {
      depth: 0.095,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 4,
      curveSegments: 24,
    });
    deck.rotateX(-Math.PI / 2);

    // Clear lid top plate
    const roof = new THREE.ExtrudeGeometry(outer, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 28,
    });
    roof.rotateX(-Math.PI / 2);

    // True seamless hollow squircle perimeter wall for the clear lid (no intersecting boxes!)
    const wallShape = createRoundedRectShape(0.895, 0.895, 0.225);
    const holePath = createRoundedRectPath(0.835, 0.835, 0.195);
    wallShape.holes.push(holePath);
    const skirt = new THREE.ExtrudeGeometry(wallShape, {
      depth: 0.125,
      bevelEnabled: false,
      curveSegments: 28,
    });
    skirt.rotateX(-Math.PI / 2);

    return { baseGeo: base, deckGeo: deck, lidRoofGeo: roof, lidSkirtGeo: skirt };
  }, []);

  const clearPolyMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#e6f2ec",
        roughness: 0.07,
        metalness: 0.03,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
    [],
  );

  const clearStemMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#eef6f2",
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1,
        transparent: true,
        opacity: 0.48,
      }),
    [],
  );

  const ceramicBlackMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#101413",
        roughness: 0.15,
        metalness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      }),
    [],
  );

  useFrame((_, dt) => {
    if (lid.current) {
      lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, caseOpen ? -1.42 : 0, 7.5, dt);
    }
    if (buds.current) {
      buds.current.position.y = THREE.MathUtils.damp(buds.current.position.y, caseOpen ? 0.205 : 0.186, 7.5, dt);
      buds.current.rotation.x = THREE.MathUtils.damp(buds.current.rotation.x, caseOpen ? -0.08 : 0, 7.5, dt);
    }
    if (led.current) {
      led.current.color.set(caseOpen ? "#63f2a6" : "#ff3b3b");
    }
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("earbuds");
  };

  // Precision Nothing Ear (2024) dual-chamber stem earbud
  const nothingBud = (side: "left" | "right") => {
    const dir = side === "left" ? -1 : 1;
    return (
      <group key={side} position={[dir * 0.205, 0, -0.015]} rotation={[0, dir * -0.22, 0]} renderOrder={1}>
        {/* Angled glossy ceramic-black dual-chamber acoustic driver body */}
        <group position={[dir * 0.018, 0.014, -0.11]} rotation={[0.12, dir * 0.28, 0]}>
          <mesh scale={[1.02, 0.68, 1.18]} material={ceramicBlackMat} castShadow>
            <sphereGeometry args={[0.076, 28, 22]} />
          </mesh>
          {/* Silver pressure-equalization acoustic mesh vent on top of driver */}
          <mesh position={[0, 0.052, 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.016, 18]} />
            <meshStandardMaterial color="#b4c0ba" metalness={0.88} roughness={0.25} />
          </mesh>
          {/* Angled acoustic nozzle + liquid-silicone oval ear tip */}
          <mesh position={[dir * -0.058, -0.006, -0.032]} rotation={[0, 0, dir * 1.35]}>
            <cylinderGeometry args={[0.026, 0.03, 0.04, 18]} />
            <meshStandardMaterial color="#1c211f" roughness={0.4} />
          </mesh>
          <mesh position={[dir * -0.082, -0.01, -0.044]} scale={[0.92, 1.08, 0.96]}>
            <sphereGeometry args={[0.046, 22, 18]} />
            <meshStandardMaterial color="#181c1a" roughness={0.68} />
          </mesh>
        </group>

        {/* Signature Nothing Transparent Prism Stem */}
        <group position={[dir * 0.026, 0.016, 0.068]}>
          {/* Internal multi-layer PCB strip visible through clear stem */}
          <RoundedBox args={[0.036, 0.014, 0.21]} radius={0.005} position={[0, -0.002, 0]}>
            <meshStandardMaterial color="#1a201e" roughness={0.42} metalness={0.35} />
          </RoundedBox>
          {/* White micro-label block on internal PCB */}
          <mesh position={[0, 0.006, -0.03]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.024, 0.065]} />
            <meshBasicMaterial color="#eef4f0" />
          </mesh>
          {/* Gold MEMS mic + RF trace pad */}
          <mesh position={[0, 0.006, -0.082]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.006, 12]} />
            <meshStandardMaterial color="#d4a359" metalness={0.92} roughness={0.2} />
          </mesh>
          {/* Signature Nothing L/R Color Dot: WHITE on Left, NOTHING RED on Right */}
          <mesh position={[0, 0.007, 0.048]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.012, 18]} />
            <meshBasicMaterial color={side === "right" ? "#ff2828" : "#ffffff"} />
          </mesh>
          {/* Dual bottom gold pogo charging pads */}
          {[-0.009, 0.009].map((px) => (
            <mesh key={px} position={[px, -0.012, 0.088]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.006, 12]} />
              <meshStandardMaterial color="#e0b366" metalness={0.95} roughness={0.18} />
            </mesh>
          ))}
          {/* Rounded crystal-clear polycarbonate stem shell */}
          <RoundedBox args={[0.056, 0.036, 0.235]} radius={0.012} material={clearStemMat} renderOrder={2} />
        </group>
      </group>
    );
  };

  return (
    <group position={[-3.42, 0, 1.08]} rotation={[0, 0.56, 0]}>
      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("earbuds");
        }}
        onPointerOut={() => onHover(null)}
      >
        {/* Smooth CAD squircle outer base */}
        <mesh geometry={baseGeo} position={[0, 0.02, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#161b19" roughness={0.34} metalness={0.42} />
        </mesh>

        {/* Sculpted matte-white Nothing inner contour deck */}
        <mesh geometry={deckGeo} material={MAT.white} position={[0, 0.068, 0]} receiveShadow />

        {/* Dual recessed acoustic driver cavities + stem channels */}
        {[-0.205, 0.205].map((x, idx) => (
          <group key={x} position={[x, 0.178, -0.02]} rotation={[0, idx === 0 ? 0.2 : -0.2, 0]}>
            <mesh position={[0, 0, -0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.1, 0.85, 1]}>
              <circleGeometry args={[0.086, 24]} />
              <meshStandardMaterial color="#141917" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.078, 0.25]} />
              <meshStandardMaterial color="#181e1b" roughness={0.68} />
            </mesh>
          </group>
        ))}

        {/* Central Nothing pairing puck + metallic ring + pairing button */}
        <mesh position={[0, 0.179, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.068, 0.088, 32]} />
          <meshStandardMaterial color="#bcc7c1" roughness={0.28} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0.179, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.066, 28]} />
          <meshStandardMaterial color="#e3eae6" roughness={0.38} />
        </mesh>
        <mesh position={[-0.046, 0.18, 0.23]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.014, 16]} />
          <meshBasicMaterial color="#9aa6a0" />
        </mesh>
        <mesh position={[0.046, 0.18, 0.23]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.014, 16]} />
          <meshBasicMaterial color="#ff2828" />
        </mesh>

        {/* Precision Nothing Ear Stem Buds */}
        <group ref={buds} position={[0, 0.188, 0]}>
          {nothingBud("left")}
          {nothingBud("right")}
        </group>

        {/* Seamless Crystal-Clear Squircle Hinged Clamshell Lid (Zero Clipping) */}
        <group ref={lid} position={[0, 0.176, -0.43]}>
          {/* Brushed aluminum rear hinge barrel */}
          <mesh position={[0, 0.012, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.36, 18]} />
            <meshStandardMaterial color="#adb9b3" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Seamless hollow squircle clear perimeter wall */}
          <mesh geometry={lidSkirtGeo} material={clearPolyMat} position={[0, 0.004, 0.43]} renderOrder={3} />
          {/* Bevelled clear squircle roof plate */}
          <mesh geometry={lidRoofGeo} material={clearPolyMat} position={[0, 0.126, 0.43]} renderOrder={3} />
          {/* Signature recessed circular Nothing thumb-dimple dish on clear lid */}
          <mesh position={[0, 0.162, 0.45]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
            <torusGeometry args={[0.145, 0.0055, 12, 40]} />
            <meshStandardMaterial color="#f2faf6" transparent opacity={0.55} roughness={0.15} />
          </mesh>
        </group>

        {/* Front Pairing/SFX Status LED + Machined USB-C Bezel */}
        <mesh position={[0, 0.108, 0.458]}>
          <circleGeometry args={[0.016, 18]} />
          <meshBasicMaterial ref={led} color="#63f2a6" />
        </mesh>
        <RoundedBox args={[0.14, 0.032, 0.014]} radius={0.01} position={[0, 0.056, 0.454]}>
          <meshStandardMaterial color="#8f9c96" metalness={0.85} roughness={0.25} />
        </RoundedBox>
        <mesh position={[0, 0.056, 0.462]}>
          <planeGeometry args={[0.11, 0.016]} />
          <meshBasicMaterial color="#070908" />
        </mesh>

        <pointLight
          position={[0, 0.46, 0.1]}
          intensity={caseOpen ? 0.75 : 0.18}
          distance={1.25}
          color={caseOpen ? "#c8ffe0" : "#ff6b6b"}
        />
      </group>
      {active === "earbuds" && (
        <Label pos={[0, 0.98, 0]}>
          NOTHING EAR · {caseOpen ? "SFX LIVE · CLICK TO CLOSE & MUTE" : "SFX MUTED · CLICK TO OPEN"}
        </Label>
      )}
    </group>
  );
}

/* --------------------------------- Printer --------------------------------- */

function drawPrinterHud(
  ctx: CanvasRenderingContext2D,
  pct: number,
  printing: boolean,
  modelId: PrintModelId,
) {
  const job = PRINT_JOBS.find((j) => j.id === modelId) || PRINT_JOBS[0];
  ctx.fillStyle = "#061116";
  ctx.fillRect(0, 0, 320, 200);

  ctx.strokeStyle = printing ? "rgba(87,230,255,0.48)" : "rgba(255,180,70,0.48)";
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 312, 192);

  ctx.fillStyle = printing ? "rgba(87,230,255,0.16)" : "rgba(255,180,70,0.16)";
  ctx.fillRect(6, 6, 308, 34);

  ctx.fillStyle = "#d9f8ff";
  ctx.font = "700 12.5px ui-monospace, monospace";
  ctx.fillText(`ARCHI-FAB · ${job.material}`, 14, 27);

  ctx.fillStyle = printing ? "#63f2a6" : "#ffb03c";
  ctx.font = "700 11.5px ui-monospace, monospace";
  ctx.fillText(printing ? "● PRINTING" : "❚❚ PAUSED", 214, 27);

  ctx.fillStyle = "#7ccce0";
  ctx.font = "600 11.5px ui-monospace, monospace";
  ctx.fillText("NOZZLE", 14, 64);
  ctx.fillText("BED", 14, 92);
  ctx.fillText("LAYER", 14, 120);

  const curLayer = Math.max(1, Math.round((pct / 100) * job.totalLayers));
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 12.5px ui-monospace, monospace";
  ctx.fillText(printing ? `${job.nozzleTemp}° / ${job.nozzleTemp}°C` : `140° /   0°C`, 82, 64);
  ctx.fillText(` ${job.bedTemp}° /  ${job.bedTemp}°C`, 82, 92);
  ctx.fillText(`${curLayer} / ${job.totalLayers}`, 82, 120);

  const gx = 268, gy = 88;
  ctx.strokeStyle = job.accentHex;
  ctx.lineWidth = 2.4;
  if (modelId === "arc_reactor") {
    ctx.beginPath(); ctx.arc(gx, gy, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx, gy, 10, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * 11, gy + Math.sin(a) * 11);
      ctx.lineTo(gx + Math.cos(a) * 21, gy + Math.sin(a) * 21);
      ctx.stroke();
    }
  } else if (modelId === "badge_404") {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const px = gx + Math.cos(a) * 21;
      const py = gy + Math.sin(a) * 21;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.font = "700 10px ui-monospace, monospace";
    ctx.fillStyle = job.accentHex;
    ctx.fillText("404", gx - 10, gy + 4);
  } else {
    ctx.strokeRect(gx - 18, gy - 16, 12, 32);
    ctx.strokeRect(gx - 18, gy + 4, 36, 12);
    ctx.beginPath();
    ctx.moveTo(gx - 6, gy - 12);
    ctx.lineTo(gx + 14, gy + 4);
    ctx.stroke();
  }

  ctx.fillStyle = "#9bd7e8";
  ctx.font = "10.5px ui-monospace, monospace";
  ctx.fillText(job.gcode, 14, 153);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 13px ui-monospace, monospace";
  ctx.fillText(`${pct}%`, 268, 153);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.roundRect(14, 164, 292, 16, 8);
  ctx.fill();

  const fillW = Math.max(12, Math.round((292 * pct) / 100));
  const grad = ctx.createLinearGradient(14, 0, 306, 0);
  grad.addColorStop(0, printing ? job.accentHex : "#ffb03c");
  grad.addColorStop(1, printing ? "#63f2a6" : "#ff884d");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(14, 164, fillW, 16, 8);
  ctx.fill();
}

function Printer({
  active,
  printing,
  printModel,
  onSelect,
  onHover,
}: {
  active: Props["active"];
  printing: boolean;
  printModel: PrintModelId;
  onSelect: Props["onSelect"];
  onHover: Props["onHover"];
}) {
  const nozzle = useRef<THREE.Group>(null);
  const modelSpin = useRef<THREE.Group>(null);
  const modelGrow = useRef<THREE.Group>(null);
  const screw = useRef<THREE.Mesh>(null);
  const progress = useRef(0.52);
  const lastHudState = useRef("");

  const activeJob = useMemo(
    () => PRINT_JOBS.find((j) => j.id === printModel) || PRINT_JOBS[0],
    [printModel],
  );

  const hudTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 200;
    const ctx = canvas.getContext("2d")!;
    drawPrinterHud(ctx, 52, true, "arc_reactor");
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 4;
    t.userData.canvas = canvas;
    return t;
  }, []);

  const bedTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#111613";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(99,242,166,0.28)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  const tube = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.02, 1.78, -0.5),
      new THREE.Vector3(0.85, 2.02, -0.25),
      new THREE.Vector3(0.45, 1.98, 0),
      new THREE.Vector3(0.12, 1.86, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.02, 8);
  }, []);

  useFrame((state, dt) => {
    if (printing) progress.current = (progress.current + dt / 46) % 1;
    const p = progress.current;
    if (nozzle.current) {
      nozzle.current.position.x = Math.sin(state.clock.elapsedTime * (printing ? 2.2 : 0.3)) * 0.45;
      nozzle.current.position.y = 0.56 + p * 0.42;
    }
    if (modelGrow.current) {
      const h = 0.25 + p * 0.85;
      modelGrow.current.scale.y = h;
      modelGrow.current.position.y = 0.15;
    }
    if (modelSpin.current) modelSpin.current.rotation.y += dt * (printing ? 0.28 : 0.04);
    if (screw.current) screw.current.rotation.y += dt * (printing ? 2.4 : 0.2);

    const pctInt = Math.max(8, Math.min(99, Math.round(p * 100)));
    const key = `${pctInt}-${printing ? 1 : 0}-${printModel}`;
    if (key !== lastHudState.current) {
      lastHudState.current = key;
      const canvas = hudTex.userData.canvas as HTMLCanvasElement;
      const ctx = canvas.getContext("2d")!;
      drawPrinterHud(ctx, pctInt, printing, printModel);
      hudTex.needsUpdate = true;
    }
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("printer");
  };

  const beam = (pos: [number, number, number], args: [number, number, number], key?: string) => (
    <mesh key={key || pos.join()} position={pos} material={MAT.beam} castShadow>
      <boxGeometry args={args} />
    </mesh>
  );
  const coils = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);

  return (
    <group position={[2.95, 0, -0.7]} rotation={[0, -0.32, 0]} scale={1.22}>
      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("printer");
        }}
        onPointerOut={() => onHover(null)}
      >
        {beam([-0.8, 1.0, -0.65], [0.09, 2.0, 0.09])}
        {beam([0.8, 1.0, -0.65], [0.09, 2.0, 0.09])}
        {beam([-0.8, 1.0, 0.65], [0.09, 2.0, 0.09])}
        {beam([0.8, 1.0, 0.65], [0.09, 2.0, 0.09])}
        {beam([0, 2.02, -0.65], [1.7, 0.09, 0.09])}
        {beam([0, 2.02, 0.65], [1.7, 0.09, 0.09])}
        {beam([0, 2.02, 0], [1.7, 0.09, 1.4], "topX")}
        {beam([0, 0.1, -0.65], [1.7, 0.09, 0.09], "botB")}

        <mesh ref={screw} position={[0, 1.05, -0.65]}>
          <cylinderGeometry args={[0.028, 0.028, 1.85, 10]} />
          <meshStandardMaterial color="#8b9a8f" roughness={0.3} metalness={0.9} />
        </mesh>

        <mesh position={[0, 0.07, 0]} material={MAT.dark} receiveShadow>
          <boxGeometry args={[1.7, 0.14, 1.45]} />
        </mesh>
        <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.6, 1.35]} />
          <meshBasicMaterial map={bedTex} toneMapped={false} />
        </mesh>

        <group ref={modelSpin} position={[0, 0, 0]}>
          <group ref={modelGrow} position={[0, 0.15, 0]}>
            {printModel === "arc_reactor" && (
              <group>
                <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.38, 0.075, 14, 36]} />
                  <meshStandardMaterial
                    color="#1f3138"
                    roughness={0.28}
                    metalness={0.75}
                    emissive="#57e6ff"
                    emissiveIntensity={0.45}
                  />
                </mesh>
                <mesh position={[0, 0.12, 0]}>
                  <cylinderGeometry args={[0.17, 0.19, 0.22, 24]} />
                  <meshStandardMaterial
                    color="#a8f5ff"
                    emissive="#57e6ff"
                    emissiveIntensity={1.35}
                    roughness={0.2}
                  />
                </mesh>
                {coils.map((a) => (
                  <mesh
                    key={a}
                    position={[Math.cos(a) * 0.38, 0.17, Math.sin(a) * 0.38]}
                    rotation={[0, -a, 0]}
                  >
                    <boxGeometry args={[0.11, 0.16, 0.065]} />
                    <meshStandardMaterial color="#c88d55" roughness={0.3} metalness={0.85} />
                  </mesh>
                ))}
              </group>
            )}

            {printModel === "badge_404" && (
              <group>
                <mesh position={[0, 0.09, 0]}>
                  <cylinderGeometry args={[0.44, 0.46, 0.16, 6]} />
                  <meshStandardMaterial color="#18241e" roughness={0.4} metalness={0.5} />
                </mesh>
                <mesh position={[0, 0.19, 0]}>
                  <cylinderGeometry args={[0.35, 0.36, 0.08, 6]} />
                  <meshStandardMaterial
                    color="#63f2a6"
                    emissive="#63f2a6"
                    emissiveIntensity={0.42}
                    roughness={0.32}
                  />
                </mesh>
                {[-0.14, 0, 0.14].map((x, idx) => (
                  <mesh key={x} position={[x, 0.27, 0]}>
                    <boxGeometry args={[0.08, 0.12, idx === 1 ? 0.24 : 0.18]} />
                    <meshStandardMaterial color="#e8fff3" roughness={0.25} />
                  </mesh>
                ))}
              </group>
            )}

            {printModel === "servo_bracket" && (
              <group>
                <mesh position={[0, 0.06, 0]}>
                  <boxGeometry args={[0.72, 0.11, 0.52]} />
                  <meshStandardMaterial color="#d9821e" roughness={0.38} metalness={0.25} />
                </mesh>
                <mesh position={[-0.26, 0.26, 0]}>
                  <boxGeometry args={[0.12, 0.38, 0.52]} />
                  <meshStandardMaterial color="#f59e0b" roughness={0.35} metalness={0.25} />
                </mesh>
                {[-0.18, 0.18].map((z) => (
                  <mesh key={z} position={[-0.08, 0.18, z]} rotation={[0, 0, -0.62]}>
                    <boxGeometry args={[0.32, 0.08, 0.06]} />
                    <meshStandardMaterial color="#fbbf24" roughness={0.35} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        </group>

        <group ref={nozzle} position={[0, 0.92, 0]}>
          <mesh material={MAT.beam} castShadow>
            <boxGeometry args={[1.7, 0.09, 0.09]} />
          </mesh>
          <mesh position={[0, -0.13, 0]}>
            <boxGeometry args={[0.24, 0.2, 0.24]} />
            <meshStandardMaterial color="#39423c" roughness={0.35} metalness={0.6} />
          </mesh>
          <mesh position={[0.17, -0.13, 0]}>
            <boxGeometry args={[0.08, 0.16, 0.2]} />
            <meshStandardMaterial color="#20261f" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.3, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.05, 0.12, 14]} />
            <meshStandardMaterial
              color="#c8b18a"
              roughness={0.3}
              metalness={0.8}
              emissive="#ff9d3c"
              emissiveIntensity={printing ? 1.4 : 0.2}
            />
          </mesh>
          <pointLight
            position={[0, -0.35, 0.25]}
            intensity={printing ? 1.4 : 0.3}
            distance={2.4}
            color={activeJob.accentHex}
          />
        </group>

        <group position={[1.02, 1.62, -0.5]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.23, 0.085, 10, 28]} />
            <meshStandardMaterial color={activeJob.accentHex} roughness={0.45} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.03, 0.03, 0.3, 10]} />
            <meshStandardMaterial color="#39423c" metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
        <mesh geometry={tube}>
          <meshStandardMaterial color="#cfd8d2" roughness={0.4} transparent opacity={0.65} />
        </mesh>

        <group position={[0.8, 0.54, 0.72]} rotation={[-0.15, 0, 0]}>
          <RoundedBox args={[0.48, 0.38, 0.07]} radius={0.025} material={MAT.beam} />
          <mesh position={[-0.02, 0.02, 0.038]}>
            <planeGeometry args={[0.37, 0.23]} />
            <meshBasicMaterial map={hudTex} toneMapped={false} />
          </mesh>
          <mesh position={[0.17, -0.12, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.04, 18]} />
            <meshStandardMaterial color="#121613" roughness={0.35} metalness={0.6} />
          </mesh>
        </group>
      </group>
      {active === "printer" && (
        <Label pos={[0, 2.55, 0]}>
          3D PRINTER · {activeJob.shortLabel.toUpperCase()} · {printing ? "CLICK TO PAUSE" : "CLICK TO RESUME"}
        </Label>
      )}
    </group>
  );
}

/* ----------- 4-Pane Bengaluru Window with Live Monsoon Weather ------------- */

function drawWindowBase(ctx: CanvasRenderingContext2D, weather: WindowWeather, tSec = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, 384);
  if (weather === "monsoon") {
    sky.addColorStop(0, "#07131c");
    sky.addColorStop(0.5, "#0d2230");
    sky.addColorStop(0.85, "#153243");
    sky.addColorStop(1, "#1e404c");
  } else if (weather === "dusk") {
    sky.addColorStop(0, "#141029");
    sky.addColorStop(0.45, "#331c3d");
    sky.addColorStop(0.78, "#7c3438");
    sky.addColorStop(1, "#d97736");
  } else {
    sky.addColorStop(0, "#050b16");
    sky.addColorStop(0.55, "#0b1a2a");
    sky.addColorStop(0.85, "#112938");
    sky.addColorStop(1, "#18363f");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 384);

  if (weather === "clear") {
    const stars = [
      [64, 48, 1.4], [128, 82, 1.1], [198, 38, 1.6], [312, 54, 1.2],
      [388, 44, 1.5], [445, 92, 1.1], [92, 140, 1.0], [274, 118, 1.3],
      [420, 146, 1.2], [160, 108, 0.9], [346, 98, 1.0],
    ];
    stars.forEach(([x, y, r]) => {
      ctx.fillStyle = "rgba(220,242,255,0.75)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });

    const moonGlow = ctx.createRadialGradient(376, 86, 6, 376, 86, 78);
    moonGlow.addColorStop(0, "rgba(186,235,255,0.42)");
    moonGlow.addColorStop(1, "rgba(186,235,255,0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(280, 0, 200, 180);

    ctx.fillStyle = "#e4f6ff";
    ctx.beginPath();
    ctx.arc(376, 86, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#081423";
    ctx.beginPath();
    ctx.arc(383, 81, 15, 0, Math.PI * 2);
    ctx.fill();
  } else if (weather === "dusk") {
    const sunGlow = ctx.createRadialGradient(350, 215, 10, 350, 215, 140);
    sunGlow.addColorStop(0, "rgba(255,196,120,0.65)");
    sunGlow.addColorStop(1, "rgba(255,150,90,0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(190, 60, 310, 260);
  } else if (weather === "monsoon") {
    // Soft monsoon cloud banks + occasional distant sheet-lightning shimmer
    const flash = Math.pow(Math.max(0, Math.sin(tSec * 1.3) * Math.sin(tSec * 3.7)), 14);
    if (flash > 0.08) {
      ctx.fillStyle = `rgba(186,235,255,${flash * 0.35})`;
      ctx.fillRect(0, 0, 512, 384);
    }
  }

  // Bengaluru skyline silhouettes
  const buildings = [
    [0, 290, 58, 94], [52, 262, 66, 122], [112, 280, 48, 104],
    [154, 244, 72, 140], [220, 272, 62, 112], [276, 252, 78, 132],
    [348, 276, 58, 108], [400, 238, 68, 146], [462, 266, 54, 118],
  ];
  buildings.forEach(([x, y, w, h], bi) => {
    ctx.fillStyle = bi % 2 === 0 ? "#060d14" : "#08111a";
    ctx.fillRect(x, y, w, h);
    for (let wy = y + 12; wy < 368; wy += 16) {
      for (let wx = x + 8; wx < x + w - 10; wx += 13) {
        if ((wx * 7 + wy * 13 + bi * 5) % 5 === 0) {
          ctx.fillStyle = (wx + wy) % 2 === 0 ? "rgba(99,242,166,0.42)" : "rgba(255,208,132,0.38)";
          ctx.fillRect(wx, wy, 5, 6);
        }
      }
    }
  });

  if (weather === "monsoon") {
    // Animated diagonal Bengaluru monsoon rain streaks + glass droplets
    ctx.strokeStyle = "rgba(180,230,255,0.42)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 68; i++) {
      const rx = ((i * 83 + tSec * 190) % 560) - 24;
      const ry = ((i * 59 + tSec * 460) % 420) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 26);
      ctx.stroke();
    }
    // Glistening rain beads clinging to glass
    ctx.fillStyle = "rgba(215,245,255,0.55)";
    for (let d = 0; d < 28; d++) {
      const dx = (d * 97 + 31) % 496;
      const dy = ((d * 67 + tSec * (14 + (d % 5) * 4)) % 368) + 8;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8 + (d % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function RoomWindow({ weather }: { weather: WindowWeather }) {
  const rainClock = useRef(0);
  const skyTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext("2d")!;
    drawWindowBase(ctx, "clear", 0);
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 4;
    t.userData.canvas = canvas;
    return t;
  }, []);

  useEffect(() => {
    const canvas = skyTex.userData.canvas as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    drawWindowBase(ctx, weather, 0);
    skyTex.needsUpdate = true;
  }, [weather, skyTex]);

  useFrame((state, dt) => {
    if (weather !== "monsoon") return;
    rainClock.current += dt;
    if (rainClock.current < 0.05) return;
    rainClock.current = 0;
    const canvas = skyTex.userData.canvas as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    drawWindowBase(ctx, "monsoon", state.clock.elapsedTime);
    skyTex.needsUpdate = true;
  });

  const W = 1.88;
  const H = 1.32;
  const spillColor = weather === "dusk" ? "#fdba74" : weather === "monsoon" ? "#38bdf8" : "#7dd3fc";

  return (
    <group position={[0.42, 2.08, -2.35]}>
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[W - 0.1, H - 0.1]} />
        <meshBasicMaterial map={skyTex} toneMapped={false} />
      </mesh>
      <mesh position={[0, H / 2, 0.03]} material={MAT.windowFrame}>
        <boxGeometry args={[W + 0.08, 0.08, 0.09]} />
      </mesh>
      <mesh position={[0, -H / 2, 0.04]} material={MAT.windowFrame}>
        <boxGeometry args={[W + 0.18, 0.09, 0.14]} />
      </mesh>
      <mesh position={[-W / 2, 0, 0.03]} material={MAT.windowFrame}>
        <boxGeometry args={[0.08, H, 0.09]} />
      </mesh>
      <mesh position={[W / 2, 0, 0.03]} material={MAT.windowFrame}>
        <boxGeometry args={[0.08, H, 0.09]} />
      </mesh>
      <mesh position={[0, 0, 0.025]} material={MAT.windowFrame}>
        <boxGeometry args={[0.055, H - 0.04, 0.06]} />
      </mesh>
      <mesh position={[0, 0.02, 0.025]} material={MAT.windowFrame}>
        <boxGeometry args={[W - 0.04, 0.055, 0.06]} />
      </mesh>
      <pointLight position={[0, 0.1, 0.55]} intensity={weather === "dusk" ? 1.85 : 1.45} distance={4.5} color={spillColor} />
    </group>
  );
}

/* ------------------------------- Workbench --------------------------------- */

function Workbench({ weather }: { weather: WindowWeather }) {
  const strip = useRef<THREE.MeshStandardMaterial>(null);
  const backStrip = useRef<THREE.MeshStandardMaterial>(null);
  const glow = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const hue = (t * 0.03) % 1;
    if (strip.current) strip.current.emissive.setHSL(hue, 0.85, 0.55);
    if (backStrip.current) backStrip.current.emissive.setHSL((hue + 0.5) % 1, 0.7, 0.4);
    if (glow.current) {
      glow.current.color.setHSL(hue, 0.85, 0.6);
      glow.current.intensity = 5 + Math.sin(t * 1.4) * 1.2;
    }
  });

  return (
    <group>
      <mesh position={[0, -0.1, 0]} material={MAT.desk} receiveShadow>
        <boxGeometry args={[8.4, 0.2, 3.6]} />
      </mesh>
      <mesh position={[-3.9, -0.85, 0]} material={MAT.dark}>
        <boxGeometry args={[0.18, 1.3, 3.2]} />
      </mesh>
      <mesh position={[3.9, -0.85, 0]} material={MAT.dark}>
        <boxGeometry args={[0.18, 1.3, 3.2]} />
      </mesh>
      <mesh position={[-0.4, 0.006, 0.25]} receiveShadow>
        <boxGeometry args={[6.4, 0.012, 2.5]} />
        <meshStandardMaterial color="#0a0d0b" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.06, 1.83]}>
        <boxGeometry args={[8.4, 0.045, 0.045]} />
        <meshStandardMaterial ref={strip} color="#000000" emissive="#63f2a6" emissiveIntensity={2.4} />
      </mesh>
      <pointLight ref={glow} position={[0, -0.5, 2.1]} intensity={5} distance={7} color="#63f2a6" />
      <mesh position={[0, 2.2, -2.4]}>
        <planeGeometry args={[14, 7]} />
        <meshStandardMaterial color="#070807" roughness={1} />
      </mesh>
      <RoomWindow weather={weather} />
      <mesh position={[0, 3.1, -2.38]}>
        <boxGeometry args={[9, 0.04, 0.04]} />
        <meshStandardMaterial ref={backStrip} color="#000" emissive="#56ccf2" emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
}

/* -------------------- A.R.C.H.I.V.E Diagnostic Overlay -------------------- */

function ArchiveDiagnosticOverlay() {
  const radar = useRef<THREE.Group>(null);
  const hudMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#38bdf8",
        wireframe: true,
        transparent: true,
        opacity: 0.24,
      }),
    [],
  );

  const polarTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(56,189,248,0.42)";
    ctx.lineWidth = 1.5;
    [70, 130, 190, 244].forEach((r) => {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 48, 256 + Math.sin(a) * 48);
      ctx.lineTo(256 + Math.cos(a) * 246, 256 + Math.sin(a) * 246);
      ctx.stroke();
    }
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 246);
    grad.addColorStop(0, "rgba(87,230,255,0.22)");
    grad.addColorStop(1, "rgba(87,230,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.arc(256, 256, 246, -0.35, 0.35);
    ctx.closePath();
    ctx.fill();

    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }, []);

  useFrame((_, dt) => {
    if (radar.current) radar.current.rotation.y += dt * 0.45;
  });

  const diagTag = (pos: [number, number, number], text: string) => (
    <Html key={text} position={pos} center distanceFactor={9} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <span className="whitespace-nowrap rounded border border-sky2/60 bg-[#04131d]/85 px-2 py-0.5 font-mono text-[7.5px] tracking-[0.18em] text-sky2 shadow-[0_0_14px_rgba(56,189,248,0.35)] backdrop-blur-md">
        {text}
      </span>
    </Html>
  );

  return (
    <group>
      <group ref={radar} position={[-0.4, 0.02, 0.25]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.8, 4.8]} />
          <meshBasicMaterial map={polarTex} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      <mesh position={[-1.35, 1.05, -0.35]} material={hudMat}>
        <boxGeometry args={[3.15, 2.05, 2.25]} />
      </mesh>
      <mesh position={[1.55, 1.12, 0.72]} rotation={[0, -0.42, 0]} material={hudMat}>
        <boxGeometry args={[1.12, 2.25, 0.28]} />
      </mesh>
      <mesh position={[-3.42, 0.22, 1.08]} rotation={[0, 0.56, 0]} material={hudMat}>
        <boxGeometry args={[0.98, 0.42, 0.98]} />
      </mesh>
      <mesh position={[2.95, 1.25, -0.7]} rotation={[0, -0.32, 0]} material={hudMat}>
        <boxGeometry args={[2.15, 2.5, 1.85]} />
      </mesh>

      {diagTag([-1.35, 2.38, -0.35], "SYS-01 · OMEN 16 · WIN11 · PYTORCH MIL")}
      {diagTag([1.55, 2.42, 0.72], "SYS-02 · NOTHING (2) · 5-ZONE GLYPH BUS")}
      {diagTag([-3.42, 0.74, 1.08], "SYS-03 · NOTHING EAR · AUDIO GATE")}
      {diagTag([2.95, 2.75, -0.7], "SYS-04 · ARCHI-FAB · Z-STEPPER TELEMETRY")}
      {diagTag([-3.48, 2.32, -0.45], "SYS-05 · PORTRAIT TMUX · GIT STREAM")}
      {diagTag([-3.92, 2.68, -1.05], "SYS-06 · SWING-ARM OPTICS · 3000K")}
    </group>
  );
}

/* ------ Vertical Portrait Code Monitor + Articulated Swing-Arm Lamp -------- */

function drawVerticalMonitorScreen(
  ctx: CanvasRenderingContext2D,
  caseOpen: boolean,
  pomodoroLabel?: string | null,
  tick = 0,
) {
  ctx.fillStyle = "#060a08";
  ctx.fillRect(0, 0, 360, 640);

  // tmux status header
  ctx.fillStyle = "#0e1713";
  ctx.fillRect(0, 0, 360, 32);
  ctx.fillStyle = "#63f2a6";
  ctx.font = "700 12px ui-monospace, monospace";
  ctx.fillText("tmux [1:monitor*]", 14, 21);
  ctx.fillStyle = "#7dd3fc";
  ctx.fillText("A.R.C.H.I.V.E", 238, 21);

  // Pane 1: Pomodoro / Study Sprint HUD
  ctx.fillStyle = "#0b120f";
  ctx.beginPath();
  ctx.roundRect(14, 46, 332, 108, 12);
  ctx.fill();
  ctx.strokeStyle = pomodoroLabel ? "rgba(251,191,36,0.5)" : "rgba(99,242,166,0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = pomodoroLabel ? "#fbbf24" : "#63f2a6";
  ctx.font = "700 11px ui-monospace, monospace";
  ctx.fillText(pomodoroLabel ? "● DEEP WORK SPRINT ACTIVE" : "● WORKSTATION TELEMETRY", 28, 72);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 26px ui-monospace, monospace";
  ctx.fillText(pomodoroLabel || "GPU 58°C · 84%", 28, 110);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = "11px ui-monospace, monospace";
  ctx.fillText(
    caseOpen ? "EAR CASE: OPEN (SFX/SYNTH LIVE)" : "EAR CASE: SEALED (AUDIO MUTED)",
    28,
    138,
  );

  // Pane 2: @Crepify git commit & system log stream
  ctx.fillStyle = "#090e0c";
  ctx.beginPath();
  ctx.roundRect(14, 168, 332, 268, 12);
  ctx.fill();

  ctx.fillStyle = "#56ccf2";
  ctx.font = "700 11px ui-monospace, monospace";
  ctx.fillText("$ git log --oneline @Crepify", 26, 194);

  const logs = [
    ["a84c12e", "CAD Nothing Phone 2 + Ear"],
    ["7f31b04", "CivicEye INT8 12.5MB ONNX"],
    ["d60c62a", "PANDA ABMIL 0.728 QWK Lab"],
    ["91e04b2", "AgriPulse bottle-cap PWA"],
    ["54b19c0", "MetrikAI /health cold-start"],
    ["3c82a11", "ShopOnGo 3-sensor fusion"],
    ["10f9d44", "Supabase sole-owner RLS"],
  ];
  logs.forEach(([sha, msg], i) => {
    const y = 222 + i * 28;
    ctx.fillStyle = "#63f2a6";
    ctx.font = "700 11.5px ui-monospace, monospace";
    ctx.fillText(sha, 26, y);
    ctx.fillStyle = "#d5e6dc";
    ctx.font = "11.5px ui-monospace, monospace";
    ctx.fillText(msg, 94, y);
  });

  // Pane 3: Live CPU / Bus bar graph
  ctx.fillStyle = "#090e0c";
  ctx.beginPath();
  ctx.roundRect(14, 450, 332, 172, 12);
  ctx.fill();
  ctx.fillStyle = "#63f2a6";
  ctx.font = "700 11px ui-monospace, monospace";
  ctx.fillText("HTOP · OMEN16 WORKER THREADS", 26, 476);

  for (let b = 0; b < 12; b++) {
    const bx = 28 + b * 25;
    const h = 34 + ((b * 23 + tick * 17) % 72);
    ctx.fillStyle = b % 3 === 0 ? "#56ccf2" : "#63f2a6";
    ctx.beginPath();
    ctx.roundRect(bx, 598 - h, 16, h, 4);
    ctx.fill();
  }
}

function VerticalCodeMonitor({
  active,
  caseOpen,
  pomodoroLabel,
  onSelect,
  onHover,
}: {
  active: Props["active"];
  caseOpen: boolean;
  pomodoroLabel?: string | null;
  onSelect: Props["onSelect"];
  onHover: Props["onHover"];
}) {
  const tickRef = useRef(0);
  const accumRef = useRef(0);

  const screenTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 640;
    const ctx = canvas.getContext("2d")!;
    drawVerticalMonitorScreen(ctx, true, null, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 4;
    t.userData.canvas = canvas;
    return t;
  }, []);

  useEffect(() => {
    const canvas = screenTex.userData.canvas as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    drawVerticalMonitorScreen(ctx, caseOpen, pomodoroLabel, tickRef.current);
    screenTex.needsUpdate = true;
  }, [caseOpen, pomodoroLabel, screenTex]);

  useFrame((_, dt) => {
    accumRef.current += dt;
    if (accumRef.current < 0.85) return;
    accumRef.current = 0;
    tickRef.current += 1;
    const canvas = screenTex.userData.canvas as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    drawVerticalMonitorScreen(ctx, caseOpen, pomodoroLabel, tickRef.current);
    screenTex.needsUpdate = true;
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("monitor");
  };

  return (
    <group position={[-3.48, 0, -0.45]} rotation={[0, 0.56, 0]}>
      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("monitor");
        }}
        onPointerOut={() => onHover(null)}
      >
        {/* Heavy VESA Desk Stand Base + Vertical Column */}
        <RoundedBox args={[0.62, 0.04, 0.54]} radius={0.015} position={[0, 0.02, -0.08]} castShadow receiveShadow>
          <meshStandardMaterial color="#161b19" roughness={0.38} metalness={0.7} />
        </RoundedBox>
        <mesh position={[0, 0.78, -0.18]} castShadow>
          <cylinderGeometry args={[0.042, 0.048, 1.5, 18]} />
          <meshStandardMaterial color="#242c28" roughness={0.32} metalness={0.78} />
        </mesh>
        {/* VESA tilt arm */}
        <mesh position={[0, 1.18, -0.09]}>
          <boxGeometry args={[0.14, 0.14, 0.16]} />
          <meshStandardMaterial color="#1d2421" roughness={0.35} metalness={0.75} />
        </mesh>

        {/* Portrait 9:16 Thin-Bezel Monitor */}
        <group position={[0, 1.18, 0]} rotation={[-0.06, 0, 0]}>
          <RoundedBox args={[1.08, 1.88, 0.065]} radius={0.03} material={MAT.dark} castShadow />
          <mesh position={[0, 0, 0.036]}>
            <planeGeometry args={[1.0, 1.78]} />
            <meshBasicMaterial map={screenTex} toneMapped={false} />
          </mesh>
          {/* Power status micro-LED */}
          <mesh position={[0.44, -0.9, 0.036]}>
            <circleGeometry args={[0.01, 12]} />
            <meshBasicMaterial color="#63f2a6" />
          </mesh>
        </group>
      </group>
      {active === "monitor" && (
        <Label pos={[0, 2.32, 0]}>PORTRAIT CODE DISPLAY · CLICK TO OPEN ZSH TERMINAL</Label>
      )}
    </group>
  );
}

function ArticulatedDeskLamp({
  active,
  lampOn,
  onSelect,
  onHover,
}: {
  active: Props["active"];
  lampOn: boolean;
  onSelect: Props["onSelect"];
  onHover: Props["onHover"];
}) {
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("lamp");
  };

  const brassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#c89d54",
        roughness: 0.26,
        metalness: 0.88,
      }),
    [],
  );

  const armMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1b211f",
        roughness: 0.36,
        metalness: 0.72,
      }),
    [],
  );

  return (
    <group position={[-3.95, 0, -1.2]} rotation={[0, 0.68, 0]}>
      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("lamp");
        }}
        onPointerOut={() => onHover(null)}
      >
        {/* Heavy Cast-Metal Circular Base */}
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.31, 0.08, 28]} />
          <meshStandardMaterial color="#141817" roughness={0.42} metalness={0.68} />
        </mesh>
        {/* Brass base collar + tactile rocker switch */}
        <mesh position={[0, 0.11, 0]} material={brassMat}>
          <cylinderGeometry args={[0.055, 0.065, 0.07, 20]} />
        </mesh>

        {/* Lower Twin Swing Arm */}
        <group position={[0, 0.14, 0]} rotation={[0.26, 0, -0.18]}>
          {[-0.024, 0.024].map((ox) => (
            <mesh key={ox} position={[ox, 0.58, 0]} material={armMat} castShadow>
              <cylinderGeometry args={[0.016, 0.016, 1.18, 12]} />
            </mesh>
          ))}
          {/* Tension spring */}
          <mesh position={[0, 0.45, -0.035]} material={brassMat}>
            <cylinderGeometry args={[0.012, 0.012, 0.52, 10]} />
          </mesh>

          {/* Elbow Knuckle Joint */}
          <group position={[0, 1.18, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={brassMat}>
              <cylinderGeometry args={[0.038, 0.038, 0.09, 18]} />
            </mesh>

            {/* Upper Articulated Boom Reaching Forward */}
            <group rotation={[0.78, 0, 0.12]}>
              {[-0.02, 0.02].map((ox) => (
                <mesh key={ox} position={[ox, 0.54, 0]} material={armMat} castShadow>
                  <cylinderGeometry args={[0.014, 0.014, 1.08, 12]} />
                </mesh>
              ))}

              {/* Wrist Brass Swivel + Conical Architect Lamp Head */}
              <group position={[0, 1.08, 0]} rotation={[0.68, 0, 0]}>
                <mesh material={brassMat}>
                  <sphereGeometry args={[0.036, 16, 16]} />
                </mesh>
                {/* Top heat-vent cap */}
                <mesh position={[0, 0.06, 0]} material={brassMat}>
                  <cylinderGeometry args={[0.065, 0.085, 0.07, 22]} />
                </mesh>
                {/* Matte-black spun-aluminum conical shade */}
                <mesh position={[0, -0.07, 0]} castShadow>
                  <coneGeometry args={[0.24, 0.24, 28, 1, true]} />
                  <meshStandardMaterial
                    color="#151918"
                    roughness={0.38}
                    metalness={0.62}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {/* Warm tungsten LED diffuser bulb */}
                <mesh position={[0, -0.08, 0]}>
                  <sphereGeometry args={[0.075, 20, 20]} />
                  <meshStandardMaterial
                    color={lampOn ? "#fff3d6" : "#2a2e2c"}
                    emissive={lampOn ? "#ffbe5c" : "#000000"}
                    emissiveIntensity={lampOn ? 3.2 : 0}
                    roughness={0.2}
                  />
                </mesh>
                {/* Warm study light spill across left workstation */}
                <pointLight
                  position={[0, -0.22, 0.08]}
                  intensity={lampOn ? 5.2 : 0}
                  distance={5.2}
                  color="#ffd28a"
                />
              </group>
            </group>
          </group>
        </group>
      </group>
      {active === "lamp" && (
        <Label pos={[0.25, 2.55, 0.4]}>
          ARCHITECT STUDY LAMP · {lampOn ? "3000K WARM ON · CLICK OFF" : "OFF · CLICK FOR STUDY BEAM"}
        </Label>
      )}
    </group>
  );
}

/* --------------------- Cinematic Camera Bookmark Rig ----------------------- */

function CameraBookmarkRig({
  preset,
  triggerSeq,
  controlsRef,
}: {
  preset: CameraPreset;
  triggerSeq: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const animating = useRef(false);
  const goalPos = useRef(new THREE.Vector3(0, 2.1, 6.9));
  const goalTarget = useRef(new THREE.Vector3(0, 0.7, 0));
  const lastTrigger = useRef(triggerSeq);

  useEffect(() => {
    if (triggerSeq === lastTrigger.current && triggerSeq === 0) return;
    lastTrigger.current = triggerSeq;
    const spec = CAMERA_PRESETS.find((p) => p.id === preset) || CAMERA_PRESETS[0];
    goalPos.current.set(...spec.pos);
    goalTarget.current.set(...spec.target);
    animating.current = true;
  }, [preset, triggerSeq]);

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const cancel = () => {
      animating.current = false;
    };
    ctrl.addEventListener("start", cancel);
    return () => {
      ctrl.removeEventListener("start", cancel);
    };
  }, [controlsRef]);

  useFrame((_, dt) => {
    if (!animating.current) return;
    const step = 1 - Math.exp(-5.5 * dt);
    camera.position.lerp(goalPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(goalTarget.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(goalPos.current) < 0.025) {
      animating.current = false;
    }
  });

  return null;
}

/* ---------------------------------- Scene ---------------------------------- */

function Scene(props: Props) {
  const rig = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useFrame((state, dt) => {
    if (!rig.current) return;
    const { x, y } = state.pointer;
    rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, x * 0.04, 2.5, dt);
    rig.current.rotation.x = THREE.MathUtils.damp(rig.current.rotation.x, -y * 0.018, 2.5, dt);
  });

  return (
    <>
      <ambientLight intensity={props.archiveMode ? 0.98 : props.weather === "dusk" ? 0.92 : 0.85} />
      <hemisphereLight
        args={[
          props.archiveMode ? "#bae6fd" : props.weather === "dusk" ? "#fed7aa" : "#cfeee0",
          "#0a0c0b",
          0.55,
        ]}
      />
      <directionalLight position={[4, 7, 5]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight
        position={[-4, 2.5, 3]}
        intensity={props.archiveMode ? 8 : 6}
        distance={11}
        color={props.archiveMode ? "#38bdf8" : props.weather === "dusk" ? "#fb923c" : "#63f2a6"}
      />
      <pointLight
        position={[4.5, 2, 2.5]}
        intensity={props.archiveMode ? 7.5 : 5}
        distance={11}
        color={props.weather === "dusk" ? "#f472b6" : "#56ccf2"}
      />
      <group ref={rig}>
        <Workbench weather={props.weather} />
        {props.archiveMode && <ArchiveDiagnosticOverlay />}
        <VerticalCodeMonitor
          active={props.active}
          caseOpen={props.caseOpen}
          pomodoroLabel={props.pomodoroLabel}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
        <ArticulatedDeskLamp
          active={props.active}
          lampOn={props.lampOn}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
        <Laptop active={props.active} siteIdx={props.siteIdx} onSelect={props.onSelect} onHover={props.onHover} />
        <Phone
          active={props.active}
          flipped={props.flipped}
          glyphSignal={props.glyphSignal}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
        <Earbuds
          active={props.active}
          caseOpen={props.caseOpen}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
        <Printer
          active={props.active}
          printing={props.printing}
          printModel={props.printModel}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
      </group>
      <ContactShadows position={[0, -1.48, 0]} opacity={0.55} scale={16} blur={2.6} far={4} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={0.78}
        maxPolarAngle={1.5}
        minAzimuthAngle={-0.88}
        maxAzimuthAngle={0.88}
        target={[0, 0.7, 0]}
      />
      <CameraBookmarkRig
        preset={props.cameraPreset}
        triggerSeq={props.cameraTriggerSeq}
        controlsRef={controlsRef}
      />
    </>
  );
}

export default function DeskScene(props: Props) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.8]}
      camera={{ position: [0, 2.1, 6.9], fov: 38 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  );
}
