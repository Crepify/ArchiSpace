"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { defaultSiteContent, type SiteContent } from "@/data/content";
import { getSupabaseBrowserClient } from "@/lib/supabase";

const SiteContentContext = createContext<SiteContent>(defaultSiteContent);

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from("archispace_site_content")
          .select("profile, projects, certificates, hackathons, now_status")
          .eq("id", "live")
          .maybeSingle();

        if (cancelled || error || !data) return;

        setContent((prev) => ({
          profile: data.profile && Object.keys(data.profile).length ? { ...prev.profile, ...data.profile } : prev.profile,
          projects: Array.isArray(data.projects) && data.projects.length ? data.projects : prev.projects,
          certificates: Array.isArray(data.certificates) && data.certificates.length ? data.certificates : prev.certificates,
          hackathons: Array.isArray(data.hackathons) && data.hackathons.length ? data.hackathons : prev.hackathons,
          nowStatus: data.now_status && Object.keys(data.now_status).length ? { ...prev.nowStatus, ...data.now_status } : prev.nowStatus,
        }));
      } catch {
        // Offline or unreachable — bundled verified defaults stay visible
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return <SiteContentContext.Provider value={content}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
