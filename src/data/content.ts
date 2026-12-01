// Real content — seeded from Archit's verified profile, projects, and earned certificates,
// and dynamically overridable via the Supabase-backed Owner Management System (/owner).

export const OWNER_EMAIL = "architrenjeev@gmail.com";

export type ProfileData = {
  name: string;
  firstName: string;
  headline: string;
  location: string;
  badge: string;
  heroLine: string;
  heroSub: string;
  bio: string[];
  github: string;
  siteUrl: string;
  skills: string[];
};

export type Project = {
  id: string;
  title: string;
  context: string;
  status: string;
  statusLive?: boolean;
  description: string;
  image: string;
  url?: string;
  urlLabel?: string;
  span: string;
};

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  date: string;
  badge: string;
  description: string;
  image: string;
  pdfUrl?: string;
};

export type HackathonNote = {
  id: string;
  event: string;
  project: string;
  outcome: string;
};

export type NowStatus = {
  semester: string;
  campus: string;
  focus: string;
  updatedLabel: string;
};

export type SiteContent = {
  profile: ProfileData;
  projects: Project[];
  certificates: Certificate[];
  hackathons: HackathonNote[];
  nowStatus: NowStatus;
};

export const skills = [
  "Backend development & configuration",
  "Full-stack development (working knowledge)",
  "GitHub configuration",
  "Vercel",
  "Supabase",
  "Prompt engineering",
  "MATLAB (Certified Onramp)",
  "Game development (familiarity)",
  "Web development & hosting fundamentals",
  "UI fundamentals",
  "AI model training (learning)",
];

export const profile: ProfileData = {
  name: "Archit Renjeev",
  firstName: "Archit",
  headline: "Backend-focused developer · AI & Data Science student",
  location: "Bengaluru, India",
  badge: "AI & Data Science student · Bengaluru",
  heroLine: "I build software that runs in the real world.",
  heroSub: "Everything on this desk is real and built by me.",
  bio: [
    "Born in Kerala and raised in Bengaluru, I'm a backend-focused developer and AI & Data Science student with a love for gaming, technology and the automotive world. I'm curious about it all: software, hardware, electronics, mechanical systems, cars and bikes.",
    "I'm drawn to new-generation technology, especially AI, and I'm currently learning AI model training. I'm also a big Iron Man fan. For me, the excitement is in understanding how things work and finding ways to build something useful.",
    "I enjoy listening, simplifying ideas, suggesting new directions and bringing people together. Entrepreneurship is a big part of what I aspire to, and I hope to build a startup one day with my friends and partners in 404 Error Found.",
  ],
  github: "https://github.com/Crepify",
  siteUrl: "https://architspace.vercel.app",
  skills,
};

export const projects: Project[] = [
  {
    id: "civiceye",
    title: "CivicEye",
    context: "Our flagship project · 404 Error Found",
    status: "Live",
    statusLive: true,
    description:
      "CivicEye is the flagship and passion project of 404 Error Found. A shared idea we care deeply about and continue to build together.",
    image: "/screens/civiceye-site.jpg",
    url: "https://civiceye.co.in",
    urlLabel: "Visit civiceye.co.in",
    span: "md:col-span-7",
  },
  {
    id: "agripulse",
    title: "AgriPulse",
    context: "NexHack · IITM Delhi",
    status: "Hackathon build — shortlisted, travelled to Delhi",
    statusLive: false,
    description:
      "AgriPulse was our agritech app project for NexHack at IITM Delhi. It aimed to bring leaf scanning, a central marketplace for farmers to sell their crops, and other supporting features into one app.",
    image: "/screens/agripulse-app.jpg",
    span: "md:col-span-5",
  },
  {
    id: "metrikai",
    title: "MetrikAI",
    context: "SIH · National hackathon",
    status: "Live",
    statusLive: true,
    description: "MetrikAI is our SIH project, created for a national hackathon.",
    image: "/screens/metrikai.jpg",
    url: "https://metrik-steel.vercel.app",
    urlLabel: "Visit metrik-steel.vercel.app",
    span: "md:col-span-5",
  },
  {
    id: "archispace",
    title: "ArchiSpace",
    context: "This website · personal universe & workspace",
    status: "Live",
    statusLive: true,
    description:
      "My personal site and owner workspace — a public portfolio with Amrita screenshot-OCR & relative grading tools, plus private owner management backed by Supabase.",
    image: "/screens/archispace-new.jpg",
    url: "https://architspace.vercel.app",
    urlLabel: "Visit architspace.vercel.app",
    span: "md:col-span-7",
  },
];

export const certificates: Certificate[] = [
  {
    id: "cert-nexhack-2026",
    title: "NexHack 2.0 — National Level Hackathon",
    issuer: "NexVerse IITM · Institute of Information Technology & Management, Janakpuri",
    date: "5 September 2026",
    badge: "Hackathon Participation",
    description:
      "Awarded for participating in the Online Round of NexHack 2.0 (AgriPulse) organized by NexVerse IITM in collaboration with the Department of Computer Science.",
    image: "/certificates/nexhack-2026.jpg",
    pdfUrl: "/certificates/archit-renjeev-nexhack-2026.pdf",
  },
  {
    id: "cert-matlab-onramp-2026",
    title: "MATLAB Onramp — 100% Course Completion",
    issuer: "MathWorks | Training Services",
    date: "18 November 2026",
    badge: "Technical Training",
    description: "Successfully completed 100% of MathWorks' self-paced MATLAB Onramp training course.",
    image: "/certificates/matlab-onramp-2026.jpg",
    pdfUrl: "/certificates/archit-renjeev-matlab-onramp-2026.pdf",
  },
];

export const hackathonNotes: HackathonNote[] = [
  {
    id: "hack-nexhack",
    event: "NexHack 2.0 · IITM Delhi",
    project: "AgriPulse",
    outcome: "Shortlisted from the online round and travelled to Delhi; narrowly missed making the elimination round.",
  },
  {
    id: "hack-sih",
    event: "Smart India Hackathon (SIH)",
    project: "MetrikAI",
    outcome: "Built MetrikAI for a national hackathon.",
  },
];

export const nowStatus: NowStatus = {
  semester: "2026–27 Odd Sem · B.Tech AI & DS (Sem 1)",
  campus: "Amrita School of AI · Bengaluru",
  focus: "Backend architecture, AI model training & CivicEye",
  updatedLabel: "Dec 2026",
};

export const defaultSiteContent: SiteContent = {
  profile,
  projects,
  certificates,
  hackathons: hackathonNotes,
  nowStatus,
};

export const legacyUrl = (page: "owner" | "tools" | "share" | "resume") => `/${page}`;
