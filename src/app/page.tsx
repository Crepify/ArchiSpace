import Hero from "@/components/Hero";
import WorkBento from "@/components/WorkBento";
import CivicLensSandbox from "@/components/CivicLensSandbox";
import SystemsWorkbench from "@/components/SystemsWorkbench";
import CrewLabSection from "@/components/CrewLabSection";
import BuildLogsSection from "@/components/BuildLogsSection";
import BuilderGuestbook from "@/components/BuilderGuestbook";
import { ToolkitMarquee, About, Journey, Contact } from "@/components/Sections";

export default function Home() {
  return (
    <main>
      <Hero />
      <WorkBento />
      <CivicLensSandbox />
      <SystemsWorkbench />
      <ToolkitMarquee />
      <CrewLabSection />
      <BuildLogsSection />
      <About />
      <Journey />
      <BuilderGuestbook />
      <Contact />
    </main>
  );
}
