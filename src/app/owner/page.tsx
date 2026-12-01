"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  OWNER_EMAIL,
  defaultSiteContent,
  type Certificate,
  type SiteContent,
} from "@/data/content";
import {
  computeAttendanceAdvice,
  createDefaultSem1Courses,
  type CourseRecord,
} from "@/lib/amrita-grading";
import AmritaAcademicWorkbench from "@/components/AmritaAcademicWorkbench";
import SectionGTimetable from "@/components/SectionGTimetable";
import {
  Lock,
  Mail,
  KeyRound,
  ShieldCheck,
  Save,
  LogOut,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  CalendarCheck,
  Award,
  Share2,
  Download,
  Copy,
  Sparkles,
  FileText,
} from "lucide-react";

type WorkspaceNote = {
  id: string;
  title: string;
  category: string;
  pinned: boolean;
  body: string;
  updatedAt: string;
};

type WorkspaceTask = {
  id: string;
  title: string;
  done: boolean;
  due?: string;
};

type PrivateWorkspaceData = {
  term: string;
  targetCgpa: number;
  minAttendance: number;
  courses: CourseRecord[];
  notes: WorkspaceNote[];
  tasks: WorkspaceTask[];
};

type ShareRecord = {
  id: string;
  title: string;
  created_at: string;
  expires_at: string | null;
  revoked_at: string | null;
};

type CollabInviteRecord = {
  id: string;
  sender_name: string;
  sender_contact: string;
  role_type: string;
  project_interest: string;
  pitch: string;
  status: "unread" | "reviewed" | "archived";
  created_at: string;
};

type OwnerBuildLog = {
  id: string;
  slug: string;
  title: string;
  tag: string;
  read_time: string;
  summary: string;
  body: string;
  code_snippet: string;
  published: boolean;
  sort_order: number;
};

type OwnerGuestbookEntry = {
  id: string;
  handle: string;
  role_badge: string;
  message: string;
  sig_hash: string;
  approved: boolean;
  created_at: string;
};

type OwnerStudySession = {
  id: string;
  course_code: string;
  duration_mins: number;
  notes: string;
  completed_at: string;
};

const createInitialWorkspace = (): PrivateWorkspaceData => ({
  term: "2026-27 Odd Sem",
  targetCgpa: 9.2,
  minAttendance: 75,
  courses: createDefaultSem1Courses(true),
  notes: [],
  tasks: [],
});

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomHexToken(): string {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function OwnerPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [verifiedOwner, setVerifiedOwner] = useState(false);

  // Auth gate states
  const [authTab, setAuthTab] = useState<"password" | "magic" | "setup">("password");
  const [emailInput, setEmailInput] = useState(OWNER_EMAIL);
  const [passwordInput, setPasswordInput] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Owner dashboard states
  const [activeTab, setActiveTab] = useState<"marks" | "attendance" | "cms" | "notes" | "invites" | "logs" | "guestbook">("marks");
  const [invites, setInvites] = useState<CollabInviteRecord[]>([]);
  const [buildLogs, setBuildLogs] = useState<OwnerBuildLog[]>([]);
  const [guestbookRows, setGuestbookRows] = useState<OwnerGuestbookEntry[]>([]);
  const [studyRows, setStudyRows] = useState<OwnerStudySession[]>([]);
  const [newLogTitle, setNewLogTitle] = useState("");
  const [newLogTag, setNewLogTag] = useState("BACKEND · SYSTEMS");
  const [newLogSummary, setNewLogSummary] = useState("");
  const [newLogBody, setNewLogBody] = useState("");
  const [newLogSnippet, setNewLogSnippet] = useState("");
  const [workspace, setWorkspace] = useState<PrivateWorkspaceData>(createInitialWorkspace);
  const [revision, setRevision] = useState<number>(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string>("Synced with Supabase");

  // CMS state
  const [cms, setCms] = useState<SiteContent>(defaultSiteContent);
  const [cmsSaving, setCmsSaving] = useState(false);
  const [cmsNotice, setCmsNotice] = useState<string>("");
  const [uploadingCertIdx, setUploadingCertIdx] = useState<number | null>(null);

  // Password update modal/inline
  const [showPassBox, setShowPassBox] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  // Shares state
  const [shares, setShares] = useState<ShareRecord[]>([]);
  const [shareTitle, setShareTitle] = useState("Semester 1 Standing Snapshot");
  const [shareExpiryDays, setShareExpiryDays] = useState(7);
  const [createdShareUrl, setCreatedShareUrl] = useState("");

  const loadOwnerData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();

    // 1. Load private workspace
    const { data: wsRow } = await supabase
      .from("archispace_workspace")
      .select("data, revision, updated_at")
      .eq("id", "owner")
      .maybeSingle();

    if (wsRow?.data && typeof wsRow.data === "object") {
      const d = wsRow.data as Partial<PrivateWorkspaceData>;
      setWorkspace({
        term: d.term || "2026-27 Odd Sem",
        targetCgpa: d.targetCgpa ?? 9.2,
        minAttendance: d.minAttendance ?? 75,
        courses: Array.isArray(d.courses) && d.courses.length ? d.courses : createDefaultSem1Courses(true),
        notes: Array.isArray(d.notes) ? d.notes : [],
        tasks: Array.isArray(d.tasks) ? d.tasks : [],
      });
      setRevision(Number(wsRow.revision || 1));
      setSaveBanner(`Loaded cloud revision #${wsRow.revision || 1}`);
    }

    // 2. Load live CMS
    const { data: cmsRow } = await supabase
      .from("archispace_site_content")
      .select("profile, projects, certificates, hackathons, now_status")
      .eq("id", "live")
      .maybeSingle();

    if (cmsRow) {
      setCms({
        profile: cmsRow.profile && Object.keys(cmsRow.profile).length ? { ...defaultSiteContent.profile, ...cmsRow.profile } : defaultSiteContent.profile,
        projects: Array.isArray(cmsRow.projects) && cmsRow.projects.length ? cmsRow.projects : defaultSiteContent.projects,
        certificates: Array.isArray(cmsRow.certificates) && cmsRow.certificates.length ? cmsRow.certificates : defaultSiteContent.certificates,
        hackathons: Array.isArray(cmsRow.hackathons) && cmsRow.hackathons.length ? cmsRow.hackathons : defaultSiteContent.hackathons,
        nowStatus: cmsRow.now_status && Object.keys(cmsRow.now_status).length ? { ...defaultSiteContent.nowStatus, ...cmsRow.now_status } : defaultSiteContent.nowStatus,
      });
    }

    // 3. Load shares
    const { data: shareRows } = await supabase
      .from("archispace_shares")
      .select("id, title, created_at, expires_at, revoked_at")
      .order("created_at", { ascending: false });
    if (shareRows) setShares(shareRows as ShareRecord[]);

    // 4. Load 404 Error Found collaboration invites
    const { data: inviteRows } = await supabase
      .from("archispace_collab_invites")
      .select("*")
      .order("created_at", { ascending: false });
    if (inviteRows) setInvites(inviteRows as CollabInviteRecord[]);

    // 5. Load Engineering Build Logs
    const { data: logRows } = await supabase
      .from("archispace_build_logs")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (logRows) setBuildLogs(logRows as OwnerBuildLog[]);

    // 6. Load Guestbook entries & Pomodoro Study Sessions
    const { data: gbRows } = await supabase
      .from("archispace_guestbook")
      .select("*")
      .order("created_at", { ascending: false });
    if (gbRows) setGuestbookRows(gbRows as OwnerGuestbookEntry[]);

    const { data: stRows } = await supabase
      .from("archispace_study_sessions")
      .select("*")
      .order("completed_at", { ascending: false })
      .limit(30);
    if (stRows) setStudyRows(stRows as OwnerStudySession[]);
  }, []);

  const verifyCurrentSession = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setVerifiedOwner(false);
        setCheckingSession(false);
        return;
      }

      const { data: isOwner, error } = await supabase.rpc("is_archispace_owner");
      if (error || !isOwner) {
        await supabase.auth.signOut();
        setVerifiedOwner(false);
        setAuthMessage({
          ok: false,
          text: `Access denied. Only verified ${OWNER_EMAIL} can unlock the owner workspace.`,
        });
        setCheckingSession(false);
        return;
      }

      setVerifiedOwner(true);
      await loadOwnerData();
    } catch {
      setVerifiedOwner(false);
    } finally {
      setCheckingSession(false);
    }
  }, [loadOwnerData]);

  useEffect(() => {
    verifyCurrentSession();
    const supabase = getSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        verifyCurrentSession();
      } else {
        setVerifiedOwner(false);
      }
    });
    return () => subscription.unsubscribe();
  }, [verifyCurrentSession]);

  const checkAllowedEmail = (raw: string) => {
    const clean = raw.trim().toLowerCase();
    if (clean !== OWNER_EMAIL) {
      setAuthMessage({
        ok: false,
        text: `Owner workspace is locked exclusively to ${OWNER_EMAIL}.`,
      });
      return null;
    }
    return clean;
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = checkAllowedEmail(emailInput);
    if (!email) return;
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: passwordInput,
      });
      if (error) {
        throw new Error(
          error.message.includes("Invalid login credentials")
            ? "Invalid credentials — if this is your first login on the new ArchiSpace Supabase project, use 'First-Time Setup' or 'Magic Link' to initialize your owner account."
            : error.message,
        );
      }
      setAuthMessage({ ok: true, text: "Signed in! Loading private workspace…" });
    } catch (err) {
      setAuthMessage({ ok: false, text: err instanceof Error ? err.message : "Sign-in failed." });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleFirstTimeSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = checkAllowedEmail(emailInput);
    if (!email) return;
    if (passwordInput.length < 8) {
      setAuthMessage({ ok: false, text: "Choose a password of at least 8 characters." });
      return;
    }
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password: passwordInput,
        options: {
          emailRedirectTo: `${window.location.origin}/owner`,
        },
      });
      if (error) throw error;
      if (data.session) {
        setAuthMessage({ ok: true, text: "Owner account initialized and unlocked!" });
      } else {
        setAuthMessage({
          ok: true,
          text: `Verification email sent to ${OWNER_EMAIL}. Click the confirmation link in Gmail — after that, your password will work anytime.`,
        });
      }
    } catch (err) {
      setAuthMessage({ ok: false, text: err instanceof Error ? err.message : "Could not initialize account." });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = checkAllowedEmail(emailInput);
    if (!email) return;
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/owner`,
        },
      });
      if (error) throw error;
      setOtpSent(true);
      setAuthMessage({
        ok: true,
        text: `Sign-in link sent to ${OWNER_EMAIL}. Click the link in your inbox (or enter the OTP code if configured).`,
      });
    } catch (err) {
      setAuthMessage({ ok: false, text: err instanceof Error ? err.message : "Could not send email." });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = checkAllowedEmail(emailInput);
    if (!email) return;
    setAuthBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otpCode.trim(),
        type: "email",
      });
      if (error) throw error;
      setAuthMessage({ ok: true, text: "Verified! Unlocking workspace…" });
    } catch (err) {
      setAuthMessage({ ok: false, text: err instanceof Error ? err.message : "Invalid or expired code." });
    } finally {
      setAuthBusy(false);
    }
  };

  const saveWorkspaceToCloud = async (nextData = workspace) => {
    setSaving(true);
    setSaveBanner("Saving to private Supabase…");
    try {
      const supabase = getSupabaseBrowserClient();
      const nextRev = revision + 1;
      const { error } = await supabase.from("archispace_workspace").upsert({
        id: "owner",
        data: nextData,
        revision: nextRev,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      setRevision(nextRev);
      setDirty(false);
      setSaveBanner(`Saved privately · rev #${nextRev}`);
    } catch (err) {
      setSaveBanner(err instanceof Error ? `Save error: ${err.message}` : "Could not save to cloud.");
    } finally {
      setSaving(false);
    }
  };

  const updateWorkspace = (updater: (prev: PrivateWorkspaceData) => PrivateWorkspaceData) => {
    setWorkspace((prev) => {
      const next = updater(prev);
      setDirty(true);
      setSaveBanner("Unsaved changes — click Save Privately");
      return next;
    });
  };

  const publishSiteContent = async () => {
    setCmsSaving(true);
    setCmsNotice("Publishing to live homepage…");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.from("archispace_site_content").upsert({
        id: "live",
        profile: cms.profile,
        projects: cms.projects,
        certificates: cms.certificates,
        hackathons: cms.hackathons,
        now_status: cms.nowStatus,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      setCmsNotice("Published! Public homepage now reflects your updates.");
    } catch (err) {
      setCmsNotice(err instanceof Error ? `Publish failed: ${err.message}` : "Publish failed.");
    } finally {
      setCmsSaving(false);
    }
  };

  const handleUploadCertificateFile = async (certIdx: number, file: File, field: "image" | "pdfUrl") => {
    setUploadingCertIdx(certIdx);
    try {
      const supabase = getSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || (field === "pdfUrl" ? "pdf" : "jpg");
      const safePath = `cert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from("certificates").upload(safePath, file, {
        upsert: true,
        contentType: file.type,
      });
      if (error) throw error;
      const { data: pub } = supabase.storage.from("certificates").getPublicUrl(safePath);
      setCms((prev) => ({
        ...prev,
        certificates: prev.certificates.map((c, i) =>
          i === certIdx ? { ...c, [field]: pub.publicUrl } : c,
        ),
      }));
      setCmsNotice(`Uploaded ${field === "pdfUrl" ? "PDF" : "certificate preview"} to Supabase Storage! Click 'Publish to Homepage' to go live.`);
    } catch (err) {
      setCmsNotice(err instanceof Error ? `Upload error: ${err.message}` : "Upload failed.");
    } finally {
      setUploadingCertIdx(null);
    }
  };

  const handleUpdatePassword = async () => {
    if (newPassword.length < 8) {
      setSaveBanner("Password must be at least 8 characters.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setSaveBanner(`Password error: ${error.message}`);
    } else {
      setSaveBanner("Owner password updated!");
      setNewPassword("");
      setShowPassBox(false);
    }
  };

  const handleCreateShareSnapshot = async () => {
    try {
      const supabase = getSupabaseBrowserClient();
      const token = randomHexToken();
      const tokenHash = await sha256Hex(token);
      const items = [
        {
          type: "Semester Marks Summary",
          title: workspace.term,
          body: workspace.courses
            .filter((c) => c.entries.length > 0)
            .map(
              (c) =>
                `${c.code} · ${c.name}: ${c.entries.map((e) => `${e.exam} ${e.obtained}/${e.max}`).join(", ")}`,
            )
            .join("\n"),
        },
        ...workspace.notes.slice(0, 3).map((n) => ({
          type: `Note · ${n.category}`,
          title: n.title || "Untitled",
          body: n.body,
        })),
      ].filter((x) => x.body.trim().length > 0);

      if (!items.length) return;

      const expiresAt =
        shareExpiryDays > 0
          ? new Date(Date.now() + shareExpiryDays * 86400000).toISOString()
          : null;

      const { error } = await supabase.from("archispace_shares").insert({
        token_hash: tokenHash,
        title: shareTitle.trim() || "ArchiSpace Snapshot",
        items,
        expires_at: expiresAt,
      });
      if (error) throw error;

      const link = `${window.location.origin}/share#${token}`;
      setCreatedShareUrl(link);

      const { data: shareRows } = await supabase
        .from("archispace_shares")
        .select("id, title, created_at, expires_at, revoked_at")
        .order("created_at", { ascending: false });
      if (shareRows) setShares(shareRows as ShareRecord[]);
    } catch (err) {
      setSaveBanner(err instanceof Error ? err.message : "Share failed.");
    }
  };

  const handleRevokeShare = async (id: string) => {
    const supabase = getSupabaseBrowserClient();
    await supabase
      .from("archispace_shares")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id);
    setShares((prev) =>
      prev.map((s) => (s.id === id ? { ...s, revoked_at: new Date().toISOString() } : s)),
    );
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    setVerifiedOwner(false);
  };

  if (checkingSession) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center px-5 pt-28">
        <p className="font-mono text-xs tracking-[0.28em] text-white/45">CHECKING SUPABASE OWNER SESSION…</p>
      </main>
    );
  }

  /* --------------------------- UNLOCKED GATE UI --------------------------- */
  if (!verifiedOwner) {
    return (
      <main className="mx-auto max-w-xl px-5 pb-28 pt-32 sm:pt-36">
        <div className="rounded-4xl border border-white/10 bg-panel p-7 shadow-2xl sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 font-mono text-[10px] tracking-[0.22em] text-accent">
            <Lock size={12} /> OWNER MANAGEMENT SYSTEM · SUPABASE RLS
          </div>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
            Your space.<br />Your eyes first.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-mist">
            Protected by your dedicated <span className="text-white/90">ArchiSpace</span> Supabase project. Database triggers &amp; Row Level Security permit only{" "}
            <span className="font-mono text-xs text-accent">{OWNER_EMAIL}</span>.
          </p>

          {/* Auth Mode Tabs */}
          <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-black/40 p-1.5 text-xs">
            <button
              type="button"
              onClick={() => { setAuthTab("password"); setAuthMessage(null); }}
              className={`rounded-xl py-2 font-medium transition ${
                authTab === "password" ? "bg-accent text-black" : "text-white/65 hover:text-white"
              }`}
            >
              Password Login
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab("magic"); setAuthMessage(null); }}
              className={`rounded-xl py-2 font-medium transition ${
                authTab === "magic" ? "bg-accent text-black" : "text-white/65 hover:text-white"
              }`}
            >
              Magic Link / OTP
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab("setup"); setAuthMessage(null); }}
              className={`rounded-xl py-2 font-medium transition ${
                authTab === "setup" ? "bg-accent text-black" : "text-white/65 hover:text-white"
              }`}
            >
              First-Time Setup
            </button>
          </div>

          {authTab === "password" && (
            <form onSubmit={handlePasswordSignIn} className="mt-5 space-y-4">
              <label className="block text-xs text-white/70">
                Owner Email
                <div className="relative mt-1.5">
                  <Mail size={15} className="absolute left-3.5 top-3 text-white/40" />
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full rounded-2xl border border-white/15 bg-black/50 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-accent"
                  />
                </div>
              </label>

              <label className="block text-xs text-white/70">
                Password
                <div className="relative mt-1.5">
                  <KeyRound size={15} className="absolute left-3.5 top-3 text-white/40" />
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter your owner password"
                    className="w-full rounded-2xl border border-white/15 bg-black/50 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-accent"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
              >
                {authBusy ? "Verifying…" : "Sign in to Owner Console"}
              </button>
            </form>
          )}

          {authTab === "magic" && (
            <div className="mt-5 space-y-4">
              <form onSubmit={handleSendMagicLink} className="space-y-4">
                <label className="block text-xs text-white/70">
                  Owner Email
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-accent"
                  />
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
                >
                  {authBusy ? "Sending…" : "Send Sign-In Link to Gmail"}
                </button>
              </form>

              {otpSent && (
                <form onSubmit={handleVerifyOtp} className="border-t border-white/10 pt-4">
                  <label className="block text-xs text-white/70">
                    Have a one-time code from the email?
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="6 or 8-digit code"
                        className="flex-1 rounded-2xl border border-white/15 bg-black/50 px-4 py-2 font-mono text-sm text-white outline-none focus:border-accent"
                      />
                      <button
                        type="submit"
                        disabled={authBusy}
                        className="rounded-2xl bg-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/25"
                      >
                        Verify
                      </button>
                    </div>
                  </label>
                </form>
              )}
            </div>
          )}

          {authTab === "setup" && (
            <form onSubmit={handleFirstTimeSetup} className="mt-5 space-y-4">
              <p className="rounded-2xl border border-white/10 bg-black/35 p-3.5 text-xs leading-relaxed text-mist">
                First time signing into your newly provisioned <b className="text-white">ArchiSpace</b> Supabase project? Choose your owner password below — Supabase will send a one-time confirmation link to{" "}
                <span className="font-mono text-accent">{OWNER_EMAIL}</span>.
              </p>
              <label className="block text-xs text-white/70">
                Owner Email (Locked)
                <input
                  type="email"
                  readOnly
                  value={OWNER_EMAIL}
                  className="mt-1.5 w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-2.5 font-mono text-sm text-white/70"
                />
              </label>
              <label className="block text-xs text-white/70">
                Create Owner Password (min 8 characters)
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Choose a strong password"
                  className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-accent"
                />
              </label>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
              >
                {authBusy ? "Creating owner login…" : "Initialize Owner Account"}
              </button>
            </form>
          )}

          {authMessage && (
            <div
              className={`mt-5 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed ${
                authMessage.ok
                  ? "border-accent/35 bg-accent/10 text-white/90"
                  : "border-red-400/35 bg-red-500/10 text-red-200"
              }`}
            >
              {authMessage.ok ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent" />
              ) : (
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-400" />
              )}
              <span>{authMessage.text}</span>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-white/45">
            <span>Public visitor?</span>
            <Link href="/tools" className="text-accent hover:underline">
              Use public Marks OCR &amp; SGPA calculator →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  /* ----------------------- VERIFIED OWNER DASHBOARD ----------------------- */
  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-28 sm:pt-32">
      {/* Owner Command Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-accent/30 bg-[radial-gradient(500px_180px_at_0%_0%,rgba(99,242,166,0.12),transparent_70%),rgba(14,19,17,0.9)] px-5 py-4 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] tracking-[0.22em] text-accent">VERIFIED SOLE OWNER</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white/75">
                {OWNER_EMAIL}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/65">{saveBanner}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveWorkspaceToCloud()}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              dirty
                ? "bg-accent text-black hover:brightness-110"
                : "border border-white/15 bg-white/[0.06] text-white/85 hover:bg-white/[0.12]"
            }`}
          >
            <Save size={14} /> {saving ? "Saving…" : "Save Privately"}
          </button>

          <button
            type="button"
            onClick={() => {
              const blob = new Blob([JSON.stringify({ workspace, cms }, null, 2)], {
                type: "application/json",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `archispace-owner-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs text-white/80 hover:bg-white/[0.09]"
          >
            <Download size={13} /> Backup
          </button>

          <button
            type="button"
            onClick={() => setShowPassBox((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs text-white/80 hover:bg-white/[0.09]"
          >
            <KeyRound size={13} /> Password
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs text-white/75 hover:border-red-400/40 hover:text-red-300"
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </div>

      {showPassBox && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-panel p-4">
          <span className="text-xs text-white/75">Set / update owner password for instant sign-in:</span>
          <input
            type="password"
            placeholder="New password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="rounded-xl border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white"
          />
          <button
            type="button"
            onClick={handleUpdatePassword}
            className="rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-black"
          >
            Save password
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {[
          { id: "marks", label: "Amrita Marks OCR & Relative SGPA", icon: Sparkles },
          { id: "attendance", label: "Attendance & Tasks", icon: CalendarCheck },
          { id: "cms", label: "Site & Certificates CMS", icon: Award },
          { id: "notes", label: "Private Notes & Shares", icon: BookOpen },
          {
            id: "invites",
            label: `404 Collab Inbox${invites.filter((x) => x.status === "unread").length ? ` (${invites.filter((x) => x.status === "unread").length})` : ""}`,
            icon: Mail,
          },
          { id: "logs", label: `Build Logs (${buildLogs.length})`, icon: FileText },
          { id: "guestbook", label: `Guestbook & Sprints (${guestbookRows.length})`, icon: ShieldCheck },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id as typeof activeTab)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium transition ${
              activeTab === id
                ? "bg-accent text-black"
                : "border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.09]"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: AMRITA MARKS OCR & RELATIVE SGPA */}
      {activeTab === "marks" && (
        <AmritaAcademicWorkbench
          mode="owner"
          courses={workspace.courses}
          minAttendance={workspace.minAttendance}
          targetCgpa={workspace.targetCgpa}
          onCoursesChange={(nextCourses) =>
            updateWorkspace((prev) => ({ ...prev, courses: nextCourses }))
          }
        />
      )}

      {/* TAB 2: ATTENDANCE & TASKS */}
      {activeTab === "attendance" && (
        <div className="space-y-8">
          <SectionGTimetable
            mode="owner"
            onLogAttendance={(courseCode, attended) => {
              updateWorkspace((prev) => ({
                ...prev,
                courses: prev.courses.map((x) =>
                  x.code === courseCode
                    ? {
                        ...x,
                        attended: attended ? x.attended + 1 : x.attended,
                        held: x.held + 1,
                      }
                    : x,
                ),
              }));
            }}
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspace.courses.map((c) => {
              const adv = computeAttendanceAdvice(c.attended, c.held, workspace.minAttendance);
              const low = adv.pct !== null && adv.pct < workspace.minAttendance;
              return (
                <div key={c.code} className="rounded-3xl border border-white/10 bg-panel p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-accent">{c.code}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                        adv.pct === null
                          ? "bg-white/10 text-white/50"
                          : low
                            ? "bg-red-500/20 text-red-300"
                            : "bg-accent/15 text-accent"
                      }`}
                    >
                      {adv.pct === null ? "NOT LOGGED" : `${adv.pct.toFixed(1)}%`}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold">{c.name}</h3>
                  <p className="mt-1 font-mono text-xs text-white/50">
                    {c.attended} / {c.held} classes attended
                  </p>
                  <p className="mt-2 text-xs text-mist">
                    {adv.pct === null
                      ? "Tap Attended or Missed to start tracking."
                      : low
                        ? `Attend next ${adv.mustAttend} classes to reach ${workspace.minAttendance}%.`
                        : `Buffer: can miss ${adv.canMiss} classes safely.`}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateWorkspace((prev) => ({
                          ...prev,
                          courses: prev.courses.map((x) =>
                            x.code === c.code ? { ...x, attended: x.attended + 1, held: x.held + 1 } : x,
                          ),
                        }))
                      }
                      className="flex-1 rounded-xl bg-accent/15 py-1.5 text-xs font-medium text-accent hover:bg-accent/25"
                    >
                      + Attended
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateWorkspace((prev) => ({
                          ...prev,
                          courses: prev.courses.map((x) =>
                            x.code === c.code ? { ...x, held: x.held + 1 } : x,
                          ),
                        }))
                      }
                      className="flex-1 rounded-xl bg-white/[0.06] py-1.5 text-xs text-white/75 hover:bg-white/[0.12]"
                    >
                      + Missed
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Semester Tasks */}
          <div className="rounded-4xl border border-white/10 bg-panel p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Semester Action Items</h3>
              <button
                type="button"
                onClick={() =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    tasks: [
                      ...prev.tasks,
                      { id: `t-${Date.now()}`, title: "New semester task", done: false },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-black"
              >
                <Plus size={13} /> Add task
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {workspace.tasks.map((t, i) => (
                <div
                  key={t.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5"
                >
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={(e) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        tasks: prev.tasks.map((x, idx) =>
                          idx === i ? { ...x, done: e.target.checked } : x,
                        ),
                      }))
                    }
                    className="h-4 w-4 accent-[#63f2a6]"
                  />
                  <input
                    value={t.title}
                    onChange={(e) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        tasks: prev.tasks.map((x, idx) =>
                          idx === i ? { ...x, title: e.target.value } : x,
                        ),
                      }))
                    }
                    className={`flex-1 bg-transparent text-sm outline-none ${
                      t.done ? "text-white/40 line-through" : "text-white"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        tasks: prev.tasks.filter((_, idx) => idx !== i),
                      }))
                    }
                    className="text-white/35 hover:text-red-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PUBLIC SITE & CERTIFICATES CMS */}
      {activeTab === "cms" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-panel p-6">
            <div>
              <p className="font-mono text-[10px] tracking-[0.22em] text-accent">LIVE PUBLIC HOMEPAGE CMS</p>
              <h2 className="mt-1 text-xl font-semibold">Manage Profile, &ldquo;Right Now&rdquo; Status &amp; Certificates</h2>
              {cmsNotice && <p className="mt-1 text-xs text-accent">{cmsNotice}</p>}
            </div>
            <button
              type="button"
              disabled={cmsSaving}
              onClick={publishSiteContent}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-black transition hover:brightness-110"
            >
              <Save size={14} /> {cmsSaving ? "Publishing…" : "Publish to Live Homepage"}
            </button>
          </div>

          {/* Hero & Now Status */}
          <div className="grid gap-6 rounded-4xl border border-white/10 bg-panel p-6 md:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-base font-semibold">Hero &amp; Headline</h3>
              <label className="block text-xs text-white/60">
                Top Badge
                <input
                  value={cms.profile.badge}
                  onChange={(e) =>
                    setCms((p) => ({ ...p, profile: { ...p.profile, badge: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs text-white/60">
                Hero Line
                <input
                  value={cms.profile.heroLine}
                  onChange={(e) =>
                    setCms((p) => ({ ...p, profile: { ...p.profile, heroLine: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs text-white/60">
                Headline
                <input
                  value={cms.profile.headline}
                  onChange={(e) =>
                    setCms((p) => ({ ...p, profile: { ...p.profile, headline: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-semibold">&ldquo;Right Now&rdquo; Telemetry Card</h3>
              <label className="block text-xs text-white/60">
                Current Semester
                <input
                  value={cms.nowStatus.semester}
                  onChange={(e) =>
                    setCms((p) => ({
                      ...p,
                      nowStatus: { ...p.nowStatus, semester: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs text-white/60">
                Current Focus
                <input
                  value={cms.nowStatus.focus}
                  onChange={(e) =>
                    setCms((p) => ({
                      ...p,
                      nowStatus: { ...p.nowStatus, focus: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs text-white/60">
                Updated Month Label
                <input
                  value={cms.nowStatus.updatedLabel}
                  onChange={(e) =>
                    setCms((p) => ({
                      ...p,
                      nowStatus: { ...p.nowStatus, updatedLabel: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>
          </div>

          {/* Certificates Manager + Direct Supabase Storage Upload */}
          <div className="rounded-4xl border border-white/10 bg-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold">Certificates Shelf ({cms.certificates.length})</h3>
                <p className="text-xs text-mist">
                  Upload certificate images &amp; PDFs directly to your Supabase Storage bucket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextCert: Certificate = {
                    id: `cert-${Date.now()}`,
                    title: "New Certificate",
                    issuer: "Issuing Organization",
                    date: "Dec 2026",
                    badge: "Verified Credential",
                    description: "Short note about what you completed or achieved.",
                    image: "/certificates/matlab-onramp-2026.jpg",
                  };
                  setCms((p) => ({ ...p, certificates: [nextCert, ...p.certificates] }));
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15"
              >
                <Plus size={14} /> Add certificate
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {cms.certificates.map((cert, idx) => (
                <div
                  key={cert.id}
                  className="grid gap-4 rounded-3xl border border-white/10 bg-black/35 p-5 md:grid-cols-12"
                >
                  <div className="md:col-span-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cert.image}
                      alt={cert.title}
                      className="aspect-[16/11] w-full rounded-2xl border border-white/10 object-cover"
                    />
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] text-white/85 hover:bg-white/10">
                        <Upload size={12} className="text-accent" />
                        {uploadingCertIdx === idx ? "Uploading…" : "Upload Preview Image"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadCertificateFile(idx, f, "image");
                          }}
                        />
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] text-white/85 hover:bg-white/10">
                        <Upload size={12} className="text-accent" /> Upload PDF
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadCertificateFile(idx, f, "pdfUrl");
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2.5 md:col-span-8">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        value={cert.title}
                        onChange={(e) =>
                          setCms((p) => ({
                            ...p,
                            certificates: p.certificates.map((c, i) =>
                              i === idx ? { ...c, title: e.target.value } : c,
                            ),
                          }))
                        }
                        placeholder="Certificate title"
                        className="rounded-xl border border-white/12 bg-black/50 px-3 py-2 text-sm font-medium text-white"
                      />
                      <input
                        value={cert.issuer}
                        onChange={(e) =>
                          setCms((p) => ({
                            ...p,
                            certificates: p.certificates.map((c, i) =>
                              i === idx ? { ...c, issuer: e.target.value } : c,
                            ),
                          }))
                        }
                        placeholder="Issuer"
                        className="rounded-xl border border-white/12 bg-black/50 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        value={cert.date}
                        onChange={(e) =>
                          setCms((p) => ({
                            ...p,
                            certificates: p.certificates.map((c, i) =>
                              i === idx ? { ...c, date: e.target.value } : c,
                            ),
                          }))
                        }
                        placeholder="Date"
                        className="rounded-xl border border-white/12 bg-black/50 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        value={cert.badge}
                        onChange={(e) =>
                          setCms((p) => ({
                            ...p,
                            certificates: p.certificates.map((c, i) =>
                              i === idx ? { ...c, badge: e.target.value } : c,
                            ),
                          }))
                        }
                        placeholder="Badge label"
                        className="rounded-xl border border-white/12 bg-black/50 px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={cert.description}
                      onChange={(e) =>
                        setCms((p) => ({
                          ...p,
                          certificates: p.certificates.map((c, i) =>
                            i === idx ? { ...c, description: e.target.value } : c,
                          ),
                        }))
                      }
                      className="w-full rounded-xl border border-white/12 bg-black/50 px-3 py-2 text-xs text-white/85"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setCms((p) => ({
                            ...p,
                            certificates: p.certificates.filter((_, i) => i !== idx),
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs text-red-400/80 hover:text-red-300"
                      >
                        <Trash2 size={13} /> Remove certificate
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRIVATE NOTES & READ-ONLY SHARES */}
      {activeTab === "notes" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-4xl border border-white/10 bg-panel p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Private Notebook ({workspace.notes.length})</h3>
              <button
                type="button"
                onClick={() =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    notes: [
                      {
                        id: `n-${Date.now()}`,
                        title: "New private note",
                        category: "Personal",
                        pinned: false,
                        body: "",
                        updatedAt: new Date().toISOString(),
                      },
                      ...prev.notes,
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-black"
              >
                <Plus size={13} /> New note
              </button>
            </div>

            {workspace.notes.map((n, idx) => (
              <div key={n.id} className="space-y-2 rounded-3xl border border-white/10 bg-black/35 p-4">
                <div className="flex items-center justify-between gap-2">
                  <input
                    value={n.title}
                    onChange={(e) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        notes: prev.notes.map((x, i) =>
                          i === idx ? { ...x, title: e.target.value, updatedAt: new Date().toISOString() } : x,
                        ),
                      }))
                    }
                    className="flex-1 bg-transparent text-sm font-semibold text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        notes: prev.notes.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-white/35 hover:text-red-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={n.body}
                  onChange={(e) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      notes: prev.notes.map((x, i) =>
                        i === idx ? { ...x, body: e.target.value, updatedAt: new Date().toISOString() } : x,
                      ),
                    }))
                  }
                  placeholder="Write private lecture notes, startup ideas, or lab checklists…"
                  className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-xs leading-relaxed text-white/85 outline-none focus:border-accent"
                />
              </div>
            ))}
          </div>

          {/* Read-Only Share Links */}
          <div className="space-y-4 rounded-4xl border border-white/10 bg-panel p-6 lg:col-span-5">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-accent">
              <Share2 size={13} /> SECRET READ-ONLY SHARES
            </div>
            <h3 className="text-lg font-semibold">Generate a snapshot link</h3>
            <p className="text-xs leading-relaxed text-mist">
              Creates a SHA-256 hashed capability link (<span className="font-mono">/share#TOKEN</span>) containing a read-only snapshot of your current standing &amp; top notes. Revoke anytime.
            </p>
            <input
              value={shareTitle}
              onChange={(e) => setShareTitle(e.target.value)}
              placeholder="Snapshot title"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <div className="flex items-center gap-2">
              <select
                value={shareExpiryDays}
                onChange={(e) => setShareExpiryDays(Number(e.target.value))}
                className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              >
                <option value={1}>Expires in 1 day</option>
                <option value={7}>Expires in 7 days</option>
                <option value={30}>Expires in 30 days</option>
                <option value={0}>No expiry</option>
              </select>
              <button
                type="button"
                onClick={handleCreateShareSnapshot}
                className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-black"
              >
                Create link
              </button>
            </div>

            {createdShareUrl && (
              <div className="rounded-2xl border border-accent/35 bg-accent/10 p-3 text-xs">
                <p className="font-medium text-accent">Copy now (token is never stored in plaintext):</p>
                <p className="mt-1 break-all font-mono text-[11px] text-white/90">{createdShareUrl}</p>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(createdShareUrl)}
                  className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/50 px-3 py-1 text-[11px] text-accent"
                >
                  <Copy size={11} /> Copy URL
                </button>
              </div>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4">
              <p className="font-mono text-[10px] tracking-[0.2em] text-white/45">EXISTING LINKS ({shares.length})</p>
              {shares.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-medium text-white/90">{s.title}</div>
                    <div className="text-[10px] text-white/45">
                      {s.revoked_at
                        ? "Revoked"
                        : s.expires_at
                          ? `Expires ${new Date(s.expires_at).toLocaleDateString()}`
                          : "Active"}
                    </div>
                  </div>
                  {!s.revoked_at && (
                    <button
                      type="button"
                      onClick={() => handleRevokeShare(s.id)}
                      className="rounded-full border border-red-400/30 px-3 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: 404 ERROR FOUND COLLAB INBOX */}
      {activeTab === "invites" && (
        <div className="space-y-4 rounded-4xl border border-white/10 bg-panel p-6 sm:p-8">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] text-accent">
              404 ERROR FOUND · PRIVATE COLLABORATION &amp; MENTORSHIP INBOX
            </p>
            <h2 className="mt-1 text-xl font-semibold">Incoming Co-Builder &amp; Mentor Notes ({invites.length})</h2>
          </div>

          {invites.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-white/10 py-10 text-center text-xs text-white/45">
              No collaboration pitches yet. Submissions from the public &ldquo;404 Error Found&rdquo; Co-Builder Lab appear here privately.
            </p>
          ) : (
            <div className="space-y-3">
              {invites.map((inv) => (
                <article
                  key={inv.id}
                  className={`rounded-3xl border p-5 ${
                    inv.status === "unread"
                      ? "border-accent/40 bg-accent/[0.06]"
                      : "border-white/10 bg-black/35"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">{inv.sender_name}</span>
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10.5px] text-accent">
                          {inv.sender_contact}
                        </span>
                        <span className="rounded-full bg-sky2/15 px-2.5 py-0.5 font-mono text-[10px] text-sky2">
                          {inv.role_type} · {inv.project_interest}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-white/40">
                        {new Date(inv.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {inv.status === "unread" && (
                        <button
                          type="button"
                          onClick={async () => {
                            const supabase = getSupabaseBrowserClient();
                            await supabase
                              .from("archispace_collab_invites")
                              .update({ status: "reviewed" })
                              .eq("id", inv.id);
                            setInvites((prev) =>
                              prev.map((x) => (x.id === inv.id ? { ...x, status: "reviewed" } : x)),
                            );
                          }}
                          className="rounded-full bg-accent px-3 py-1 text-[11px] font-medium text-black"
                        >
                          Mark reviewed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const supabase = getSupabaseBrowserClient();
                          await supabase.from("archispace_collab_invites").delete().eq("id", inv.id);
                          setInvites((prev) => prev.filter((x) => x.id !== inv.id));
                        }}
                        className="rounded-full border border-red-400/30 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-white/85">
                    {inv.pitch}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: ENGINEERING BUILD LOGS CMS */}
      {activeTab === "logs" && (
        <div className="space-y-6">
          <div className="rounded-4xl border border-white/10 bg-panel p-6 sm:p-8">
            <p className="font-mono text-[10px] tracking-[0.22em] text-accent">
              ENGINEERING FIELD NOTES · PUBLISH TO /#LOGS
            </p>
            <h2 className="mt-1 text-xl font-semibold">Write a New Engineering Build Log</h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={newLogTitle}
                onChange={(e) => setNewLogTitle(e.target.value)}
                placeholder="Log title (e.g. Scaling Supabase Realtime)"
                className="rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs text-white outline-none focus:border-accent sm:col-span-2"
              />
              <input
                value={newLogTag}
                onChange={(e) => setNewLogTag(e.target.value)}
                placeholder="Tag (e.g. PYTORCH · MIL)"
                className="rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 font-mono text-xs text-white outline-none focus:border-accent"
              />
            </div>

            <input
              value={newLogSummary}
              onChange={(e) => setNewLogSummary(e.target.value)}
              placeholder="One-line executive summary shown on the collapsed card"
              className="mt-3 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs text-white outline-none focus:border-accent"
            />

            <textarea
              rows={4}
              value={newLogBody}
              onChange={(e) => setNewLogBody(e.target.value)}
              placeholder="Full engineering writeup (separate paragraphs with a blank line)..."
              className="mt-3 w-full rounded-2xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed text-white outline-none focus:border-accent"
            />

            <textarea
              rows={3}
              value={newLogSnippet}
              onChange={(e) => setNewLogSnippet(e.target.value)}
              placeholder="Optional implementation code snippet..."
              className="mt-3 w-full rounded-2xl border border-white/10 bg-black/55 p-4 font-mono text-xs text-accent outline-none focus:border-accent"
            />

            <button
              type="button"
              onClick={async () => {
                if (!newLogTitle.trim() || !newLogSummary.trim() || !newLogBody.trim()) return;
                const slug =
                  newLogTitle
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "") +
                  "-" +
                  Date.now().toString(36).slice(-4);
                const supabase = getSupabaseBrowserClient();
                const { data } = await supabase
                  .from("archispace_build_logs")
                  .insert({
                    slug,
                    title: newLogTitle.trim(),
                    tag: newLogTag.trim() || "BACKEND",
                    read_time: "3 MIN READ",
                    summary: newLogSummary.trim(),
                    body: newLogBody.trim(),
                    code_snippet: newLogSnippet,
                    published: true,
                    sort_order: buildLogs.length + 1,
                  })
                  .select("*")
                  .single();
                if (data) {
                  setBuildLogs((prev) => [data as OwnerBuildLog, ...prev]);
                  setNewLogTitle("");
                  setNewLogSummary("");
                  setNewLogBody("");
                  setNewLogSnippet("");
                }
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-black transition hover:brightness-110"
            >
              <Plus size={14} /> Publish Field Note
            </button>
          </div>

          <div className="space-y-3 rounded-4xl border border-white/10 bg-panel p-6 sm:p-8">
            <h3 className="text-base font-semibold">Published &amp; Draft Logs ({buildLogs.length})</h3>
            {buildLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-black/35 px-4 py-3.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <span className="text-accent">{log.tag}</span>
                    <span className={log.published ? "text-emerald-300" : "text-amber-300"}>
                      {log.published ? "● LIVE" : "○ HIDDEN"}
                    </span>
                  </div>
                  <p className="mt-0.5 font-semibold text-white">{log.title}</p>
                  <p className="mt-0.5 truncate text-white/55">{log.summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const supabase = getSupabaseBrowserClient();
                      const nextPub = !log.published;
                      await supabase
                        .from("archispace_build_logs")
                        .update({ published: nextPub })
                        .eq("id", log.id);
                      setBuildLogs((prev) =>
                        prev.map((x) => (x.id === log.id ? { ...x, published: nextPub } : x)),
                      );
                    }}
                    className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-white/80 hover:border-accent/45"
                  >
                    {log.published ? "Hide" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const supabase = getSupabaseBrowserClient();
                      await supabase.from("archispace_build_logs").delete().eq("id", log.id);
                      setBuildLogs((prev) => prev.filter((x) => x.id !== log.id));
                    }}
                    className="rounded-full border border-red-400/30 px-3 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: GUESTBOOK MODERATION & POMODORO STUDY SPRINTS */}
      {activeTab === "guestbook" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 rounded-4xl border border-white/10 bg-panel p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-lg font-semibold">Builder Guestbook Moderation ({guestbookRows.length})</h2>
            <p className="text-xs text-mist">
              Approve, hide, or delete visitor entries signed via the homepage or <code>zsh sign</code> command.
            </p>
            {guestbookRows.map((g) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <span className="font-semibold text-accent">{g.handle}</span>
                    <span className="text-white/45">{g.role_badge}</span>
                    <span className="text-white/30">#{g.sig_hash}</span>
                    <span className={g.approved ? "text-emerald-300" : "text-amber-300"}>
                      {g.approved ? "● VISIBLE" : "○ HIDDEN"}
                    </span>
                  </div>
                  <p className="mt-1 text-white/85">{g.message}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const supabase = getSupabaseBrowserClient();
                      const next = !g.approved;
                      await supabase.from("archispace_guestbook").update({ approved: next }).eq("id", g.id);
                      setGuestbookRows((prev) =>
                        prev.map((x) => (x.id === g.id ? { ...x, approved: next } : x)),
                      );
                    }}
                    className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-white/80 hover:border-accent/45"
                  >
                    {g.approved ? "Hide" : "Approve"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const supabase = getSupabaseBrowserClient();
                      await supabase.from("archispace_guestbook").delete().eq("id", g.id);
                      setGuestbookRows((prev) => prev.filter((x) => x.id !== g.id));
                    }}
                    className="rounded-full border border-red-400/30 px-3 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 rounded-4xl border border-white/10 bg-panel p-6 sm:p-8 lg:col-span-5">
            <h2 className="text-lg font-semibold">Pomodoro Study Sprints ({studyRows.length})</h2>
            <p className="text-xs text-mist">
              Private deep-work sessions synced from the 3D Desk &amp; <code>/tools</code> Pomodoro timer.
            </p>
            {studyRows.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-white/10 p-4 text-xs text-white/45">
                Complete a Pomodoro sprint while logged into <code>/owner</code> to see cloud-synced sessions here.
              </p>
            ) : (
              studyRows.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 font-mono text-xs"
                >
                  <span className="font-semibold text-accent">{s.course_code}</span>
                  <span className="text-white/80">{s.duration_mins} mins</span>
                  <span className="text-[10px] text-white/40">
                    {new Date(s.completed_at).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </main>
  );
}
