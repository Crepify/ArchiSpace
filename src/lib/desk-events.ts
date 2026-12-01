export type PrintModelId = "arc_reactor" | "badge_404" | "servo_bracket";
export type CameraPreset = "overview" | "laptop" | "monitor" | "phone" | "earbuds" | "printer";
export type WindowWeather = "clear" | "monsoon" | "dusk";

export type PrintJobSpec = {
  id: PrintModelId;
  label: string;
  shortLabel: string;
  gcode: string;
  material: string;
  nozzleTemp: number;
  bedTemp: number;
  totalLayers: number;
  accentHex: string;
};

export const PRINT_JOBS: PrintJobSpec[] = [
  {
    id: "arc_reactor",
    label: "Mk-II Arc Reactor Core",
    shortLabel: "Arc Reactor",
    gcode: "mk2_arc_core_0.16mm.gcode",
    material: "PETG-CF",
    nozzleTemp: 235,
    bedTemp: 75,
    totalLayers: 240,
    accentHex: "#57e6ff",
  },
  {
    id: "badge_404",
    label: "404 Error Found Team Crest",
    shortLabel: "404 Crest",
    gcode: "404_error_crest_v2.gcode",
    material: "PLA+ MINT",
    nozzleTemp: 212,
    bedTemp: 60,
    totalLayers: 185,
    accentHex: "#63f2a6",
  },
  {
    id: "servo_bracket",
    label: "Robotic Servo Gusset Mount",
    shortLabel: "Servo Mount",
    gcode: "mg996r_gusset_mount.gcode",
    material: "ABS-PRO",
    nozzleTemp: 245,
    bedTemp: 95,
    totalLayers: 310,
    accentHex: "#f59e0b",
  },
];

export const CAMERA_PRESETS: {
  id: CameraPreset;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}[] = [
  { id: "overview", label: "Full Desk", pos: [0, 2.1, 6.9], target: [0, 0.7, 0] },
  { id: "laptop", label: "Omen 16", pos: [-0.85, 1.55, 3.05], target: [-1.42, 1.02, -0.28] },
  { id: "monitor", label: "Code Display", pos: [-2.15, 1.55, 2.55], target: [-3.45, 1.15, -0.35] },
  { id: "phone", label: "Nothing Phone", pos: [1.95, 1.28, 2.55], target: [1.55, 1.02, 0.72] },
  { id: "earbuds", label: "Nothing Ear", pos: [-2.65, 1.05, 2.38], target: [-3.42, 0.24, 1.08] },
  { id: "printer", label: "3D Printer", pos: [2.15, 1.65, 2.45], target: [2.95, 0.92, -0.7] },
];

export const WINDOW_WEATHERS: { id: WindowWeather; label: string }[] = [
  { id: "clear", label: "Clear Night" },
  { id: "monsoon", label: "BLR Monsoon" },
  { id: "dusk", label: "Warm Dusk" },
];

export type DeskCommand =
  | { type: "set_laptop_site"; idx: number }
  | { type: "cycle_laptop_site" }
  | { type: "open_ml_lab" }
  | { type: "toggle_phone_flip" }
  | { type: "toggle_earbuds_case" }
  | { type: "set_earbuds_case"; open: boolean }
  | { type: "toggle_printer_pause" }
  | { type: "set_print_model"; model: PrintModelId }
  | { type: "toggle_archive_mode" }
  | { type: "toggle_desk_lamp"; on?: boolean }
  | { type: "set_camera_preset"; preset: CameraPreset }
  | { type: "set_window_weather"; weather: WindowWeather }
  | { type: "trigger_glyph_wave"; zone?: number };

const EVENT_NAME = "archispace:desk-command";

export function dispatchDeskCommand(cmd: DeskCommand) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<DeskCommand>(EVENT_NAME, { detail: cmd }));
}

export function subscribeDeskCommands(handler: (cmd: DeskCommand) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (e: Event) => {
    const ce = e as CustomEvent<DeskCommand>;
    if (ce.detail) handler(ce.detail);
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
