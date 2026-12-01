"use client";

// The interactive 3D workbench — procedurally modelled in Three.js.
// Updated per Archit's review:
// 1. HP Omen 16 uses authentic Windows 11 browser chrome & taskbar (no macOS traffic lights).
// 2. Back wall features a 4-pane nocturnal room window (田) casting subtle moonlight.
// 3. 3D printer controller displays a live OLED telemetry HUD (temps, Z-height, % progress).
// 4. Earphones modelled accurately as Nothing Ear (flat square clear-lid case, red/white stem dots,
//    horizontal recessed buds, true hollow clamshell lid with zero clipping when closed).
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls, RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { PRINT_JOBS, type PrintModelId } from "@/lib/desk-events";

export type DeskElement = "laptop" | "phone" | "earbuds" | "printer";

export const SITES = [
  { title: "CivicEye", url: "civiceye.co.in", href: "https://civiceye.co.in", img: "/screens/civiceye-site.jpg" },
  { title: "ArchiSpace", url: "architspace.vercel.app", href: "https://architspace.vercel.app", img: "/screens/archispace-new.jpg" },
  { title: "MetrikAI", url: "metrik-steel.vercel.app", href: "https://metrik-steel.vercel.app", img: "/screens/metrik-site.jpg" },
];

type Props = {
  active: DeskElement | null;
  siteIdx: number;
  flipped: boolean;
  caseOpen: boolean;
  printing: boolean;
  printModel: PrintModelId;
  onSelect: (el: DeskElement) => void;
  onHover: (el: DeskElement | null) => void;
};

const MAT = {
  chassis: new THREE.MeshStandardMaterial({ color: "#101312", roughness: 0.45, metalness: 0.55 }),
  dark: new THREE.MeshStandardMaterial({ color: "#0a0c0b", roughness: 0.6, metalness: 0.3 }),
  desk: new THREE.MeshStandardMaterial({ color: "#0d100e", roughness: 0.85, metalness: 0.1 }),
  white: new THREE.MeshStandardMaterial({ color: "#eaeeec", roughness: 0.32, metalness: 0.08 }),
  beam: new THREE.MeshStandardMaterial({ color: "#2c362f", roughness: 0.38, metalness: 0.7 }),
  windowFrame: new THREE.MeshStandardMaterial({ color: "#151b18", roughness: 0.5, metalness: 0.55 }),
};

function Label({ pos, children }: { pos: [number, number, number]; children: React.ReactNode }) {
  return (
    <Html position={pos} center distanceFactor={9} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <span className="whitespace-nowrap rounded-full border border-white/10 bg-black/60 px-2.5 py-0.5 font-mono text-[8px] tracking-[0.18em] text-white/70 backdrop-blur-md">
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
      // Windows 11 dark browser titlebar + address bar (NO macOS dots)
      ctx.fillStyle = "#0b0f0d";
      ctx.fillRect(0, 0, 1024, 640);

      // Top tab strip (y: 0..34)
      ctx.fillStyle = "#0d1210";
      ctx.fillRect(0, 0, 1024, 34);

      // Active Windows tab on left
      ctx.fillStyle = "#19221e";
      ctx.beginPath();
      ctx.roundRect(12, 6, 236, 28, [8, 8, 0, 0]);
      ctx.fill();
      // Live green dot inside tab
      ctx.fillStyle = "#63f2a6";
      ctx.beginPath();
      ctx.arc(28, 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e4efe9";
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.fillText(site.title, 42, 24);
      // Tab close 'x'
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(226, 16); ctx.lineTo(234, 24);
      ctx.moveTo(234, 16); ctx.lineTo(226, 24);
      ctx.stroke();

      // New tab '+'
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.beginPath();
      ctx.moveTo(262, 15); ctx.lineTo(262, 25);
      ctx.moveTo(257, 20); ctx.lineTo(267, 20);
      ctx.stroke();

      // Windows 11 caption controls on TOP-RIGHT: Minimize (─), Maximize (□), Close (✕)
      ctx.strokeStyle = "rgba(225,235,230,0.75)";
      ctx.lineWidth = 1.6;
      // Minimize ─
      ctx.beginPath();
      ctx.moveTo(904, 18); ctx.lineTo(916, 18);
      ctx.stroke();
      // Maximize □
      ctx.strokeRect(946, 12, 11, 11);
      // Close ✕
      ctx.beginPath();
      ctx.moveTo(988, 12); ctx.lineTo(999, 23);
      ctx.moveTo(999, 12); ctx.lineTo(988, 23);
      ctx.stroke();

      // Navigation & URL toolbar (y: 34..68)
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

      // Webpage viewport (cover-crop)
      const area = { x: 0, y: 68, w: 1024, h: 532 };
      const scale = Math.max(area.w / img.width, area.h / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.x, area.y, area.w, area.h);
      ctx.clip();
      ctx.drawImage(img, area.x + (area.w - w) / 2, area.y, w, h);
      ctx.restore();

      // Windows 11 taskbar (y: 600..640)
      ctx.fillStyle = "rgba(10,13,12,0.95)";
      ctx.fillRect(0, 600, 1024, 40);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(0, 600, 1024, 1);

      // Centered Windows 11 4-square Start button + search + active browser icon
      const cx = 486;
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - 11, 610, 9, 9);
      ctx.fillRect(cx + 1, 610, 9, 9);
      ctx.fillRect(cx - 11, 622, 9, 9);
      ctx.fillRect(cx + 1, 622, 9, 9);

      // Search pill
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.beginPath();
      ctx.roundRect(cx + 22, 611, 56, 18, 9);
      ctx.fill();

      // Active browser app icon + mint indicator
      ctx.fillStyle = "#63f2a6";
      ctx.beginPath();
      ctx.arc(cx + 98, 619, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx + 93, 632, 10, 3);

      // Right system tray (ENG, Wi-Fi, clock)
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

function Laptop({ active, siteIdx, onSelect, onHover }: { active: Props["active"]; siteIdx: number; onSelect: Props["onSelect"]; onHover: Props["onHover"] }) {
  const texA = useScreenTexture(SITES[0]);
  const texB = useScreenTexture(SITES[1]);
  const texC = useScreenTexture(SITES[2]);
  const textures = [texA, texB, texC];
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
        onPointerOver={(e) => { e.stopPropagation(); onHover("laptop"); }}
        onPointerOut={() => onHover(null)}
      >
        {/* base + RGB keyboard + trackpad */}
        <RoundedBox args={[3.3, 0.16, 2.2]} radius={0.05} material={MAT.chassis} position={[0, 0.08, 0]} castShadow receiveShadow />
        <mesh position={[0, 0.165, -0.42]}>
          <boxGeometry args={[2.95, 0.012, 1.05]} />
          <meshBasicMaterial map={keyboard} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.162, 0.62]}>
          <boxGeometry args={[1.15, 0.012, 0.62]} />
          <meshStandardMaterial color="#141816" roughness={0.35} metalness={0.4} />
        </mesh>
        {/* screen, open like an Omen 16 */}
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

/* ---------------------------------- Phone ---------------------------------- */

function useGlyphTexture() {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "rgba(205,225,212,0.13)";
    ctx.beginPath();
    ctx.roundRect(6, 6, 500, 1012, 46);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(256, 235, 128, Math.PI * 0.72, Math.PI * 2.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(438, 190);
    ctx.lineTo(438, 800);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(74, 420);
    ctx.lineTo(74, 640);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 620);
    ctx.lineTo(256, 790);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 852, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(96, 900);
    ctx.lineTo(196, 806);
    ctx.stroke();
    ctx.fillStyle = "rgba(160,175,165,0.8)";
    [[36, 36], [476, 36], [36, 988], [476, 988]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    });
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 4;
    setTex(t);
    return () => t.dispose();
  }, []);
  return tex;
}

function Phone({ active, flipped, onSelect, onHover }: { active: Props["active"]; flipped: boolean; onSelect: Props["onSelect"]; onHover: Props["onHover"] }) {
  const screen = useTexture("/screens/agripulse-portrait.jpg");
  const glyphTex = useGlyphTexture();
  const flipGroup = useRef<THREE.Group>(null);
  const glyphMat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state, dt) => {
    if (flipGroup.current) {
      const target = flipped ? Math.PI : 0;
      flipGroup.current.rotation.y = THREE.MathUtils.damp(flipGroup.current.rotation.y, target, 5, dt);
    }
    if (glyphMat.current) {
      glyphMat.current.emissiveIntensity = 1.15 + Math.sin(state.clock.elapsedTime * 2.4) * 0.45;
    }
  });
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("phone");
  };
  return (
    <group position={[1.55, 0, 0.72]} rotation={[0, -0.42, 0]}>
      <group
        onClick={click}
        onPointerOver={(e) => { e.stopPropagation(); onHover("phone"); }}
        onPointerOut={() => onHover(null)}
      >
        <group ref={flipGroup} position={[0, 1.04, 0]}>
          <RoundedBox args={[0.98, 2.08, 0.11]} radius={0.09} material={MAT.chassis} castShadow />
          {/* front: AgriPulse */}
          <mesh position={[0, 0, 0.06]}>
            <planeGeometry args={[0.88, 1.94]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.9, 0.062]}>
            <circleGeometry args={[0.035, 20]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
          {/* back: transparent Glyph face */}
          <group position={[0, 0, -0.058]} rotation={[0, Math.PI, 0]}>
            {glyphTex && (
              <mesh>
                <planeGeometry args={[0.92, 1.98]} />
                <meshStandardMaterial
                  ref={glyphMat}
                  map={glyphTex}
                  transparent
                  color="#39423c"
                  emissive="#ffffff"
                  emissiveMap={glyphTex}
                  emissiveIntensity={1.6}
                  roughness={0.25}
                  metalness={0.1}
                  depthWrite={false}
                />
              </mesh>
            )}
            {[0.74, 0.5].map((y) => (
              <group key={y} position={[0, y, -0.014]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.105, 0.105, 0.035, 28]} />
                  <meshStandardMaterial color="#141816" roughness={0.2} metalness={0.7} />
                </mesh>
                <mesh position={[0, 0, -0.02]}>
                  <circleGeometry args={[0.055, 24]} />
                  <meshStandardMaterial color="#0a1420" roughness={0.1} metalness={0.4} emissive="#1d3a55" emissiveIntensity={0.7} />
                </mesh>
              </group>
            ))}
            <mesh position={[0.3, 0.88, -0.012]}>
              <circleGeometry args={[0.026, 16]} />
              <meshBasicMaterial color="#ff2d2d" />
            </mesh>
          </group>
        </group>
      </group>
      {active === "phone" && <Label pos={[0, 2.42, 0]}>NOTHING PHONE · AGRIPULSE · CLICK TO MAXIMIZE</Label>}
    </group>
  );
}

/* -------------------------- Nothing Ear (Zero Clip) ------------------------ */

function Earbuds({ active, caseOpen, onSelect, onHover }: { active: Props["active"]; caseOpen: boolean; onSelect: Props["onSelect"]; onHover: Props["onHover"] }) {
  const lid = useRef<THREE.Group>(null);
  const buds = useRef<THREE.Group>(null);
  const led = useRef<THREE.MeshBasicMaterial>(null);

  const clearLidMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#dce8e2",
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    [],
  );

  const clearStemMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#e6f0ec",
        roughness: 0.15,
        metalness: 0.08,
        transparent: true,
        opacity: 0.52,
      }),
    [],
  );

  useFrame((_, dt) => {
    // Closed = 0 rad (hollow lid lies flat on y=0.165..0.325, well above buds at y<=0.235 — ZERO clipping!)
    // Open = -1.38 rad (~79 deg open)
    if (lid.current) {
      lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, caseOpen ? -1.38 : 0, 7, dt);
    }
    if (buds.current) {
      buds.current.position.y = THREE.MathUtils.damp(buds.current.position.y, caseOpen ? 0.205 : 0.182, 7, dt);
      buds.current.rotation.x = THREE.MathUtils.damp(buds.current.rotation.x, caseOpen ? -0.1 : 0, 7, dt);
    }
    if (led.current) {
      led.current.color.set(caseOpen ? "#ffffff" : "#63f2a6");
    }
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect("earbuds");
  };

  // Authentic Nothing Ear bud lying horizontally inside the contoured square case
  // Left bud = white indicator dot; Right bud = signature Nothing red indicator dot
  const nothingBud = (side: "left" | "right") => {
    const dir = side === "left" ? -1 : 1;
    return (
      <group key={side} position={[dir * 0.205, 0, -0.01]} rotation={[0, dir * -0.18, 0]} renderOrder={1}>
        {/* Glossy black driver bulb */}
        <mesh position={[dir * 0.02, 0.008, -0.105]} scale={[0.95, 0.62, 1.05]} castShadow>
          <sphereGeometry args={[0.076, 20, 16]} />
          <meshStandardMaterial color="#121514" roughness={0.22} metalness={0.35} />
        </mesh>
        {/* White silicone ear tip pointing inward toward center puck */}
        <mesh position={[dir * -0.048, 0.004, -0.145]} rotation={[0, 0, dir * 1.25]} scale={[0.9, 1.1, 0.9]}>
          <sphereGeometry args={[0.042, 16, 14]} />
          <meshStandardMaterial color="#f0f3f1" roughness={0.55} />
        </mesh>
        {/* Transparent Nothing rectangular stem lying flat along +Z */}
        <group position={[dir * 0.025, 0.008, 0.055]}>
          {/* Internal white circuit strip */}
          <mesh position={[0, -0.002, 0]}>
            <boxGeometry args={[0.032, 0.014, 0.185]} />
            <meshStandardMaterial color="#eef2f0" roughness={0.4} />
          </mesh>
          {/* Signature Nothing dot: RED on right bud, WHITE on left bud */}
          <mesh position={[0, 0.012, 0.045]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.011, 14]} />
            <meshBasicMaterial color={side === "right" ? "#ff2b2b" : "#ffffff"} />
          </mesh>
          {/* Metallic charging contact pin */}
          <mesh position={[0, -0.008, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.009, 12]} />
            <meshStandardMaterial color="#b9c4be" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Outer clear acrylic stem shell */}
          <mesh material={clearStemMat}>
            <boxGeometry args={[0.052, 0.034, 0.215]} />
          </mesh>
        </group>
      </group>
    );
  };

  return (
    <group position={[-3.42, 0, 1.08]} rotation={[0, 0.56, 0]}>
      <group
        onClick={click}
        onPointerOver={(e) => { e.stopPropagation(); onHover("earbuds"); }}
        onPointerOut={() => onHover(null)}
      >
        {/* Nothing Ear flat square base chassis (y: 0..0.14) */}
        <RoundedBox args={[0.84, 0.14, 0.84]} radius={0.13} position={[0, 0.07, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#171b19" roughness={0.38} metalness={0.35} />
        </RoundedBox>

        {/* Contoured white inner Nothing deck (y: 0.05..0.165) */}
        <RoundedBox args={[0.76, 0.115, 0.76]} radius={0.1} material={MAT.white} position={[0, 0.108, 0]} receiveShadow />

        {/* Recessed dark diagonal wells for L & R earbuds */}
        {[-0.205, 0.205].map((x, idx) => (
          <mesh key={x} position={[x, 0.166, -0.02]} rotation={[-Math.PI / 2, 0, idx === 0 ? 0.18 : -0.18]}>
            <planeGeometry args={[0.17, 0.42]} />
            <meshStandardMaterial color="#181d1a" roughness={0.7} />
          </mesh>
        ))}

        {/* Central Nothing circular puck + L (white/grey) & R (red) case dots */}
        <mesh position={[0, 0.167, 0.03]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.072, 0.092, 28]} />
          <meshStandardMaterial color="#c4cec8" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[-0.048, 0.168, 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.015, 16]} />
          <meshBasicMaterial color="#9aa59f" />
        </mesh>
        <mesh position={[0.048, 0.168, 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.015, 16]} />
          <meshBasicMaterial color="#ff2b2b" />
        </mesh>

        {/* Horizontal Nothing Ear buds resting cleanly inside the tray */}
        <group ref={buds} position={[0, 0.182, 0]}>
          {nothingBud("left")}
          {nothingBud("right")}
        </group>

        {/* Hollow transparent Nothing Ear clamshell lid — hinged at back [0, 0.165, -0.40] */}
        <group ref={lid} position={[0, 0.165, -0.4]}>
          {/* Metal hinge barrel */}
          <mesh position={[0, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.34, 14]} />
            <meshStandardMaterial color="#9aa7a0" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* Clear top roof plate (world y = 0.305 when closed — 7cm equivalent clearance above buds!) */}
          <RoundedBox
            args={[0.84, 0.028, 0.84]}
            radius={0.014}
            material={clearLidMat}
            position={[0, 0.14, 0.4]}
            renderOrder={2}
          />
          {/* 4 clear perimeter side walls forming a true hollow shell */}
          <mesh material={clearLidMat} position={[-0.406, 0.068, 0.4]} renderOrder={2}>
            <boxGeometry args={[0.026, 0.125, 0.78]} />
          </mesh>
          <mesh material={clearLidMat} position={[0.406, 0.068, 0.4]} renderOrder={2}>
            <boxGeometry args={[0.026, 0.125, 0.78]} />
          </mesh>
          <mesh material={clearLidMat} position={[0, 0.068, 0.806]} renderOrder={2}>
            <boxGeometry args={[0.8, 0.125, 0.026]} />
          </mesh>
          <mesh material={clearLidMat} position={[0, 0.068, 0.008]} renderOrder={2}>
            <boxGeometry args={[0.8, 0.125, 0.026]} />
          </mesh>
          {/* Signature Nothing circular thumb-dimple etched on clear lid */}
          <mesh position={[0, 0.156, 0.43]} rotation={[Math.PI / 2, 0, 0]} renderOrder={3}>
            <torusGeometry args={[0.14, 0.006, 10, 32]} />
            <meshStandardMaterial color="#eef5f1" transparent opacity={0.5} roughness={0.2} />
          </mesh>
        </group>

        {/* Front status LED + USB-C port */}
        <mesh position={[0, 0.095, 0.422]}>
          <circleGeometry args={[0.016, 14]} />
          <meshBasicMaterial ref={led} color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.048, 0.421]}>
          <boxGeometry args={[0.13, 0.026, 0.006]} />
          <meshStandardMaterial color="#0b0d0c" roughness={0.4} metalness={0.6} />
        </mesh>

        <pointLight position={[0, 0.45, 0.1]} intensity={caseOpen ? 0.65 : 0.18} distance={1.1} color="#c8ffe0" />
      </group>
      {active === "earbuds" && (
        <Label pos={[0, 0.95, 0]}>NOTHING EAR · {caseOpen ? "CLICK TO CLOSE" : "CLICK TO OPEN"}</Label>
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

  // Subtle accent inner border
  ctx.strokeStyle = printing ? "rgba(87,230,255,0.48)" : "rgba(255,180,70,0.48)";
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 312, 192);

  // Header bar
  ctx.fillStyle = printing ? "rgba(87,230,255,0.16)" : "rgba(255,180,70,0.16)";
  ctx.fillRect(6, 6, 308, 34);

  ctx.fillStyle = "#d9f8ff";
  ctx.font = "700 12.5px ui-monospace, monospace";
  ctx.fillText(`ARCHI-FAB · ${job.material}`, 14, 27);

  // Status badge
  ctx.fillStyle = printing ? "#63f2a6" : "#ffb03c";
  ctx.font = "700 11.5px ui-monospace, monospace";
  ctx.fillText(printing ? "● PRINTING" : "❚❚ PAUSED", 214, 27);

  // Telemetry readouts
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

  // Mini schematic icon matching the active STL model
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

  // Job name + progress bar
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
        onPointerOver={(e) => { e.stopPropagation(); onHover("printer"); }}
        onPointerOut={() => onHover(null)}
      >
        {/* frame */}
        {beam([-0.8, 1.0, -0.65], [0.09, 2.0, 0.09])}
        {beam([0.8, 1.0, -0.65], [0.09, 2.0, 0.09])}
        {beam([-0.8, 1.0, 0.65], [0.09, 2.0, 0.09])}
        {beam([0.8, 1.0, 0.65], [0.09, 2.0, 0.09])}
        {beam([0, 2.02, -0.65], [1.7, 0.09, 0.09])}
        {beam([0, 2.02, 0.65], [1.7, 0.09, 0.09])}
        {beam([0, 2.02, 0], [1.7, 0.09, 1.4], "topX")}
        {beam([0, 0.1, -0.65], [1.7, 0.09, 0.09], "botB")}
        {/* Z lead screw */}
        <mesh ref={screw} position={[0, 1.05, -0.65]}>
          <cylinderGeometry args={[0.028, 0.028, 1.85, 10]} />
          <meshStandardMaterial color="#8b9a8f" roughness={0.3} metalness={0.9} />
        </mesh>
        {/* bed + switchable 3D printed model */}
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
                {/* Outer Arc Reactor ring */}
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
                {/* Glowing inner palladium core */}
                <mesh position={[0, 0.12, 0]}>
                  <cylinderGeometry args={[0.17, 0.19, 0.22, 24]} />
                  <meshStandardMaterial
                    color="#a8f5ff"
                    emissive="#57e6ff"
                    emissiveIntensity={1.35}
                    roughness={0.2}
                  />
                </mesh>
                {/* 10 radial copper/titanium coil segments */}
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
                {/* Hexagonal 404 Error Found emblem */}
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
                {/* Base mounting plate */}
                <mesh position={[0, 0.06, 0]}>
                  <boxGeometry args={[0.72, 0.11, 0.52]} />
                  <meshStandardMaterial color="#d9821e" roughness={0.38} metalness={0.25} />
                </mesh>
                {/* Vertical servo flange */}
                <mesh position={[-0.26, 0.26, 0]}>
                  <boxGeometry args={[0.12, 0.38, 0.52]} />
                  <meshStandardMaterial color="#f59e0b" roughness={0.35} metalness={0.25} />
                </mesh>
                {/* Reinforcing gusset ribs */}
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

        {/* gantry + extruder */}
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
            <meshStandardMaterial color="#c8b18a" roughness={0.3} metalness={0.8} emissive="#ff9d3c" emissiveIntensity={printing ? 1.4 : 0.2} />
          </mesh>
          <pointLight position={[0, -0.35, 0.25]} intensity={printing ? 1.4 : 0.3} distance={2.4} color={activeJob.accentHex} />
        </group>
        {/* filament spool + Bowden tube */}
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
        {/* Live OLED controller screen + rotary encoder knob */}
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

/* --------------------- 4-Pane Nocturnal Room Window (田) -------------------- */

function RoomWindow() {
  const skyTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext("2d")!;

    // Deep Bengaluru midnight gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 384);
    sky.addColorStop(0, "#050b16");
    sky.addColorStop(0.55, "#0b1a2a");
    sky.addColorStop(0.85, "#112938");
    sky.addColorStop(1, "#18363f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 384);

    // Subtle stars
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

    // Soft crescent moon + halo in upper-right pane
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

    // Distant nocturnal skyline silhouettes + warm/mint city lights
    const buildings = [
      [0, 290, 58, 94], [52, 262, 66, 122], [112, 280, 48, 104],
      [154, 244, 72, 140], [220, 272, 62, 112], [276, 252, 78, 132],
      [348, 276, 58, 108], [400, 238, 68, 146], [462, 266, 54, 118],
    ];
    buildings.forEach(([x, y, w, h], bi) => {
      ctx.fillStyle = bi % 2 === 0 ? "#060d14" : "#08111a";
      ctx.fillRect(x, y, w, h);
      // Tiny lit apartment/office windows
      for (let wy = y + 12; wy < 368; wy += 16) {
        for (let wx = x + 8; wx < x + w - 10; wx += 13) {
          if ((wx * 7 + wy * 13 + bi * 5) % 5 === 0) {
            ctx.fillStyle = (wx + wy) % 2 === 0 ? "rgba(99,242,166,0.42)" : "rgba(255,208,132,0.38)";
            ctx.fillRect(wx, wy, 5, 6);
          }
        }
      }
    });

    // Subtle diagonal glass sheen
    const sheen = ctx.createLinearGradient(0, 0, 512, 384);
    sheen.addColorStop(0.35, "rgba(255,255,255,0)");
    sheen.addColorStop(0.5, "rgba(200,240,255,0.06)");
    sheen.addColorStop(0.65, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 384);

    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = 4;
    return t;
  }, []);

  const W = 1.88;
  const H = 1.32;

  return (
    <group position={[0.42, 2.08, -2.35]}>
      {/* Night sky glass pane */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[W - 0.1, H - 0.1]} />
        <meshBasicMaterial map={skyTex} toneMapped={false} />
      </mesh>

      {/* Outer recessed architectural frame */}
      <mesh position={[0, H / 2, 0.03]} material={MAT.windowFrame}>
        <boxGeometry args={[W + 0.08, 0.08, 0.09]} />
      </mesh>
      <mesh position={[0, -H / 2, 0.04]} material={MAT.windowFrame}>
        {/* Window sill */}
        <boxGeometry args={[W + 0.18, 0.09, 0.14]} />
      </mesh>
      <mesh position={[-W / 2, 0, 0.03]} material={MAT.windowFrame}>
        <boxGeometry args={[0.08, H, 0.09]} />
      </mesh>
      <mesh position={[W / 2, 0, 0.03]} material={MAT.windowFrame}>
        <boxGeometry args={[0.08, H, 0.09]} />
      </mesh>

      {/* 4-pane cross mullions (田) */}
      <mesh position={[0, 0, 0.025]} material={MAT.windowFrame}>
        <boxGeometry args={[0.055, H - 0.04, 0.06]} />
      </mesh>
      <mesh position={[0, 0.02, 0.025]} material={MAT.windowFrame}>
        <boxGeometry args={[W - 0.04, 0.055, 0.06]} />
      </mesh>

      {/* Subtle cool moonlight spill from window onto the desk */}
      <pointLight position={[0, 0.1, 0.55]} intensity={1.35} distance={4.2} color="#7dd3fc" />
    </group>
  );
}

/* ------------------------------- Workbench --------------------------------- */

function Workbench() {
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
      {/* desk slab + legs */}
      <mesh position={[0, -0.1, 0]} material={MAT.desk} receiveShadow>
        <boxGeometry args={[8.4, 0.2, 3.6]} />
      </mesh>
      <mesh position={[-3.9, -0.85, 0]} material={MAT.dark}>
        <boxGeometry args={[0.18, 1.3, 3.2]} />
      </mesh>
      <mesh position={[3.9, -0.85, 0]} material={MAT.dark}>
        <boxGeometry args={[0.18, 1.3, 3.2]} />
      </mesh>
      {/* desk mat */}
      <mesh position={[-0.4, 0.006, 0.25]} receiveShadow>
        <boxGeometry args={[6.4, 0.012, 2.5]} />
        <meshStandardMaterial color="#0a0d0b" roughness={0.95} />
      </mesh>
      {/* RGB strip, front edge */}
      <mesh position={[0, -0.06, 1.83]}>
        <boxGeometry args={[8.4, 0.045, 0.045]} />
        <meshStandardMaterial ref={strip} color="#000000" emissive="#63f2a6" emissiveIntensity={2.4} />
      </mesh>
      <pointLight ref={glow} position={[0, -0.5, 2.1]} intensity={5} distance={7} color="#63f2a6" />
      {/* back wall + 4-pane window + ceiling LED line */}
      <mesh position={[0, 2.2, -2.4]}>
        <planeGeometry args={[14, 7]} />
        <meshStandardMaterial color="#070807" roughness={1} />
      </mesh>
      <RoomWindow />
      <mesh position={[0, 3.1, -2.38]}>
        <boxGeometry args={[9, 0.04, 0.04]} />
        <meshStandardMaterial ref={backStrip} color="#000" emissive="#56ccf2" emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
}

/* ---------------------------------- Scene ---------------------------------- */

function Scene(props: Props) {
  const rig = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    if (!rig.current) return;
    const { x, y } = state.pointer;
    rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, x * 0.05, 2.5, dt);
    rig.current.rotation.x = THREE.MathUtils.damp(rig.current.rotation.x, -y * 0.02, 2.5, dt);
  });
  return (
    <>
      <ambientLight intensity={0.85} />
      <hemisphereLight args={["#cfeee0", "#0a0c0b", 0.5]} />
      <directionalLight position={[4, 7, 5]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-4, 2.5, 3]} intensity={6} distance={10} color="#63f2a6" />
      <pointLight position={[4.5, 2, 2.5]} intensity={5} distance={10} color="#56ccf2" />
      <group ref={rig}>
        <Workbench />
        <Laptop active={props.active} siteIdx={props.siteIdx} onSelect={props.onSelect} onHover={props.onHover} />
        <Phone active={props.active} flipped={props.flipped} onSelect={props.onSelect} onHover={props.onHover} />
        <Earbuds active={props.active} caseOpen={props.caseOpen} onSelect={props.onSelect} onHover={props.onHover} />
        <Printer active={props.active} printing={props.printing} printModel={props.printModel} onSelect={props.onSelect} onHover={props.onHover} />
      </group>
      <ContactShadows position={[0, -1.48, 0]} opacity={0.55} scale={16} blur={2.6} far={4} />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={0.95}
        maxPolarAngle={1.48}
        minAzimuthAngle={-0.75}
        maxAzimuthAngle={0.75}
        target={[0, 0.7, 0]}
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
