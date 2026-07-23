import { Outlet } from "react-router-dom";
import { Header } from "./Header";
import { StatusCards } from "./StatusCards";
import { TabNavigation } from "./TabNavigation";
import { Footer } from "./Footer";
import { useFloodData } from "@/hooks/useFloodData";
import { useIsMobile } from "@/hooks/use-mobile";

export function AppLayout() {
  const { statusSummary, hourBucket } = useFloodData();
  const isMobile = useIsMobile();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Fixed header */}
      <Header />

      {/* Spacer for fixed header height — compact on mobile, taller on desktop */}
      <div className={`pt-12 md:pt-16 ${isMobile ? "pb-16" : ""} flex flex-1 flex-col`}>
        {/* Desktop tab navigation (below header) */}
        <TabNavigation />

        {/* Status cards */}
        <div className={`max-w-7xl mx-auto w-full ${isMobile ? "pt-8" : ""}`}>
          <StatusCards summary={statusSummary} hourBucket={hourBucket} />
        </div>
        

        {/* Main content area */}
        <main className="flex-1 w-full bg-white">
          <Outlet />
        </main>

        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
}
