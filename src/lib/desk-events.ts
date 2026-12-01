export type PrintModelId = "arc_reactor" | "badge_404" | "servo_bracket";

export type PrintJobSpec = {
  id: PrintModelId;
  shortLabel: string;
  gcode: string;
  material: string;
  nozzleTemp: number;
  bedTemp: number;
  totalLayers: number;
  accentHex: string;
  description: string;
};

export const PRINT_JOBS: PrintJobSpec[] = [
  {
    id: "arc_reactor",
    shortLabel: "Arc Reactor Mk1",
    gcode: "ARC_REACTOR_MK1.GCODE",
    material: "PETG-CF",
    nozzleTemp: 235,
    bedTemp: 70,
    totalLayers: 240,
    accentHex: "#57e6ff",
    description: "Segmented palladium-ring core & 10 radial copper coils — Iron Man tribute.",
  },
  {
    id: "badge_404",
    shortLabel: "404 Found Emblem",
    gcode: "404_FOUND_BADGE.GCODE",
    material: "PLA+ MINT",
    nozzleTemp: 210,
    bedTemp: 60,
    totalLayers: 148,
    accentHex: "#63f2a6",
    description: "Hexagonal desk emblem for Archit's team & startup crew, 404 Error Found.",
  },
  {
    id: "servo_bracket",
    shortLabel: "Robotics Servo Mount",
    gcode: "ROBO_SERVO_MNT.GCODE",
    material: "ABS-PRO",
    nozzleTemp: 245,
    bedTemp: 95,
    totalLayers: 310,
    accentHex: "#f59e0b",
    description: "Mechanical + electrical MG996R actuator bracket with reinforced ribs & M4 bores.",
  },
];

export type DeskCommandPayload =
  | { type: "set_laptop_site"; idx: number }
  | { type: "cycle_laptop_site" }
  | { type: "toggle_phone_flip" }
  | { type: "toggle_earbuds_case" }
  | { type: "toggle_printer_pause" }
  | { type: "set_print_model"; model: PrintModelId }
  | { type: "focus_desk" };

const EVENT_NAME = "archispace:desk-command";

export function dispatchDeskCommand(cmd: DeskCommandPayload) {
  if (typeof window === "undefined") return;
  if (cmd.type !== "focus_desk") {
    // Smoothly bring desk into view if user triggers a desk prop from elsewhere on "/"
    const el = document.getElementById("desk-stage");
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 80 || r.top > window.innerHeight - 80) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }
  window.dispatchEvent(new CustomEvent<DeskCommandPayload>(EVENT_NAME, { detail: cmd }));
}

export function subscribeDeskCommands(handler: (cmd: DeskCommandPayload) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (e: Event) => {
    const ce = e as CustomEvent<DeskCommandPayload>;
    if (ce.detail) handler(ce.detail);
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
