// Real experimental telemetry from Crepify/prostate-mil-project
// ("From Patches to Prognosis — Weakly Supervised Multiple Instance Learning for ISUP Prostate Cancer Grading")
// 420-slide PANDA subset: n_train = 300, n_val = 60, n_test = 60 · PyTorch 2.0+

export type EpochPoint = {
  epoch: number;
  trainLoss: number;
  valQwk: number;
  valAcc: number;
  lr: number;
};

export const MIL_RUN_CONFIG = {
  repoUrl: "https://github.com/Crepify/prostate-mil-project",
  title: "From Patches to Prognosis",
  subtitle: "Weakly Supervised MIL for ISUP Prostate Biopsy Grading (0–5) & Attention Localization",
  dataset: "PANDA Subset · 420 Whole-Slide Biopsies (300 Train / 60 Val / 60 Test)",
  backbone: "256×256 Tissue Tiling → Frozen ResNet50 (1024-d) → Gated Attention Pool (512→256) → 6 ISUP Classes",
  hyperparams: {
    in_dim: 1024,
    embed_dim: 512,
    attention_dim: 256,
    n_classes: 6,
    dropout: 0.25,
    gated: true,
    max_epochs: 50,
    batch_size: 16,
    lr: 0.0002,
    weight_decay: 1e-5,
    max_patches: 4096,
    grad_clip: 5.0,
  },
  aggregateTest: {
    qwkMean: 0.7281,
    qwkStd: 0.0132,
    accMean: 0.3889,
    accStd: 0.0255,
    macroF1Mean: 0.3272,
    macroF1Std: 0.0295,
    perSeed: [
      { seed: 0, qwk: 0.7137, acc: 0.3667, macroF1: 0.3034, bestEpoch: 33 },
      { seed: 1, qwk: 0.7308, acc: 0.3833, macroF1: 0.3182, bestEpoch: 41 },
      { seed: 2, qwk: 0.7397, acc: 0.4167, macroF1: 0.3602, bestEpoch: 41 },
    ],
  },
  modelsImplemented: [
    {
      name: "Gated ABMIL",
      file: "src/models/abmil.py",
      mechanism: "tanh(V h_k) ⊙ σ(U h_k) gated attention pooling over up to 4,096 patches/slide",
      status: "Trained (3 seeds · QWK 0.728 ± 0.013)",
    },
    {
      name: "CLAM-SB + Instance Loss",
      file: "src/models/clam_sb.py",
      mechanism: "Top-B positive / bottom-B negative pseudo-label clustering + attention sharpness ablation",
      status: "Implemented & ablation-ready",
    },
    {
      name: "Simplified TransMIL",
      file: "src/models/transmil.py",
      mechanism: "Pyramid Position Encoding Generator (PPEG) + Transformer self-attention + CLS token",
      status: "Implemented & unit-tested",
    },
  ],
};

// Sampled every 2 epochs + key checkpoints from real history_abmil_seed0/1/2.csv in Crepify/prostate-mil-project
export const ABMIL_SEED_HISTORIES: Record<0 | 1 | 2, EpochPoint[]> = {
  0: [
    { epoch: 1, trainLoss: 1.7954, valQwk: 0.3352, valAcc: 0.25, lr: 0.0002 },
    { epoch: 4, trainLoss: 1.7722, valQwk: 0.2529, valAcc: 0.25, lr: 0.000197 },
    { epoch: 8, trainLoss: 1.7305, valQwk: 0.1935, valAcc: 0.2333, lr: 0.000188 },
    { epoch: 12, trainLoss: 1.6446, valQwk: 0.4153, valAcc: 0.3, lr: 0.000173 },
    { epoch: 16, trainLoss: 1.5951, valQwk: 0.3359, valAcc: 0.25, lr: 0.000154 },
    { epoch: 19, trainLoss: 1.5571, valQwk: 0.4955, valAcc: 0.4, lr: 0.000137 },
    { epoch: 22, trainLoss: 1.5305, valQwk: 0.5181, valAcc: 0.35, lr: 0.000119 },
    { epoch: 26, trainLoss: 1.4936, valQwk: 0.5344, valAcc: 0.3167, lr: 0.000094 },
    { epoch: 30, trainLoss: 1.4664, valQwk: 0.5553, valAcc: 0.3333, lr: 0.000069 },
    { epoch: 33, trainLoss: 1.4475, valQwk: 0.5899, valAcc: 0.3667, lr: 0.000052 },
    { epoch: 36, trainLoss: 1.4463, valQwk: 0.5747, valAcc: 0.35, lr: 0.000036 },
    { epoch: 40, trainLoss: 1.4462, valQwk: 0.5608, valAcc: 0.35, lr: 0.000019 },
    { epoch: 45, trainLoss: 1.4206, valQwk: 0.5792, valAcc: 0.35, lr: 0.000005 },
  ],
  1: [
    { epoch: 1, trainLoss: 1.7975, valQwk: 0.0, valAcc: 0.1667, lr: 0.0002 },
    { epoch: 4, trainLoss: 1.7775, valQwk: 0.3299, valAcc: 0.2, lr: 0.000197 },
    { epoch: 8, trainLoss: 1.7438, valQwk: 0.3764, valAcc: 0.2167, lr: 0.000188 },
    { epoch: 12, trainLoss: 1.6763, valQwk: 0.381, valAcc: 0.2833, lr: 0.000173 },
    { epoch: 17, trainLoss: 1.593, valQwk: 0.47, valAcc: 0.3833, lr: 0.000148 },
    { epoch: 19, trainLoss: 1.5771, valQwk: 0.4952, valAcc: 0.3833, lr: 0.000137 },
    { epoch: 24, trainLoss: 1.5372, valQwk: 0.5089, valAcc: 0.3667, lr: 0.000106 },
    { epoch: 29, trainLoss: 1.4994, valQwk: 0.5022, valAcc: 0.3833, lr: 0.000075 },
    { epoch: 33, trainLoss: 1.4855, valQwk: 0.5383, valAcc: 0.4, lr: 0.000052 },
    { epoch: 35, trainLoss: 1.467, valQwk: 0.581, valAcc: 0.4, lr: 0.000041 },
    { epoch: 41, trainLoss: 1.4631, valQwk: 0.5917, valAcc: 0.3833, lr: 0.000016 },
    { epoch: 45, trainLoss: 1.4513, valQwk: 0.5799, valAcc: 0.4, lr: 0.000005 },
    { epoch: 50, trainLoss: 1.4545, valQwk: 0.5799, valAcc: 0.4, lr: 0.0 },
  ],
  2: [
    { epoch: 1, trainLoss: 1.7951, valQwk: 0.2857, valAcc: 0.2, lr: 0.0002 },
    { epoch: 4, trainLoss: 1.7789, valQwk: 0.3523, valAcc: 0.2333, lr: 0.000197 },
    { epoch: 8, trainLoss: 1.7421, valQwk: 0.3717, valAcc: 0.2667, lr: 0.000188 },
    { epoch: 12, trainLoss: 1.6632, valQwk: 0.4103, valAcc: 0.2833, lr: 0.000173 },
    { epoch: 16, trainLoss: 1.5947, valQwk: 0.4128, valAcc: 0.3, lr: 0.000154 },
    { epoch: 20, trainLoss: 1.5653, valQwk: 0.4507, valAcc: 0.3167, lr: 0.000131 },
    { epoch: 23, trainLoss: 1.5585, valQwk: 0.5023, valAcc: 0.4, lr: 0.000113 },
    { epoch: 28, trainLoss: 1.4981, valQwk: 0.5279, valAcc: 0.4167, lr: 0.000081 },
    { epoch: 30, trainLoss: 1.4909, valQwk: 0.5718, valAcc: 0.3833, lr: 0.000069 },
    { epoch: 36, trainLoss: 1.4755, valQwk: 0.565, valAcc: 0.35, lr: 0.000036 },
    { epoch: 41, trainLoss: 1.4551, valQwk: 0.5972, valAcc: 0.35, lr: 0.000016 },
    { epoch: 45, trainLoss: 1.4529, valQwk: 0.5909, valAcc: 0.35, lr: 0.000005 },
    { epoch: 50, trainLoss: 1.4505, valQwk: 0.5909, valAcc: 0.35, lr: 0.0 },
  ],
};

export type SlidePreset = {
  id: string;
  label: string;
  gleason: string;
  trueIsup: number;
  // 6x8 grid (48 tiles): 0 = background glass, 1 = benign stroma, 2 = benign gland, 3 = Gleason 3, 4 = Gleason 4/5 hotspot
  grid: number[];
};

export const DEMO_BIOPSY_SLIDES: SlidePreset[] = [
  {
    id: "slide-isup-4",
    label: "Synthetic Biopsy Core A (High-Grade Focus)",
    gleason: "4 + 4 = 8",
    trueIsup: 4,
    grid: [
      0, 0, 1, 1, 0, 0, 0, 0,
      0, 1, 2, 3, 2, 1, 0, 0,
      0, 1, 3, 4, 4, 2, 1, 0,
      0, 0, 2, 4, 4, 3, 2, 1,
      0, 0, 1, 2, 3, 3, 2, 1,
      0, 0, 0, 1, 1, 2, 1, 0,
    ],
  },
  {
    id: "slide-isup-2",
    label: "Synthetic Biopsy Core B (Intermediate Pattern)",
    gleason: "3 + 4 = 7",
    trueIsup: 2,
    grid: [
      0, 1, 1, 0, 0, 0, 0, 0,
      1, 2, 3, 2, 1, 0, 0, 0,
      0, 2, 3, 3, 2, 1, 1, 0,
      0, 1, 2, 4, 3, 2, 1, 0,
      0, 0, 1, 2, 2, 2, 1, 0,
      0, 0, 0, 1, 1, 0, 0, 0,
    ],
  },
  {
    id: "slide-isup-0",
    label: "Synthetic Biopsy Core C (Benign Tissue)",
    gleason: "Benign (0)",
    trueIsup: 0,
    grid: [
      0, 0, 0, 1, 1, 1, 0, 0,
      0, 0, 1, 2, 2, 1, 1, 0,
      0, 1, 2, 2, 1, 2, 1, 0,
      0, 1, 1, 2, 2, 1, 0, 0,
      0, 0, 1, 1, 2, 1, 0, 0,
      0, 0, 0, 1, 1, 0, 0, 0,
    ],
  },
];
