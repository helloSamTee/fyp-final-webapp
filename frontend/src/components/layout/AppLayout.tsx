import { Outlet } from "react-router-dom";
import { Header } from "./Header";
import { StatusCards } from "./StatusCards";
import { TabNavigation } from "./TabNavigation";
import { Footer } from "./Footer";
import { useFloodData } from "@/hooks/useFloodData";
import { useIsMobile } from "@/hooks/use-mobile";
import { IS_MOCK_MODE } from "@/services/mockMode";

export function AppLayout() {
  const { statusSummary} = useFloodData();
  const isMobile = useIsMobile();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Fixed header */}
      <Header />

      {/* Spacer for fixed header height — compact on mobile, taller on desktop */}
      <div className={`pt-12 md:pt-16 ${isMobile ? "pb-16" : ""} flex flex-1 flex-col`}>
        {IS_MOCK_MODE && (
          <div
            role="status"
            className="w-full bg-amber-400 text-amber-950 text-center text-sm font-semibold leading-snug py-3 px-4 md:py-2"
          >
            MOCK MODE: showing sample data, no backend API calls are made.
          </div>
        )}
        {/* Desktop tab navigation (below header) */}
        <TabNavigation />

        {/* Status cards */}
        <div className={`max-w-7xl mx-auto w-full ${isMobile ? "pt-8" : ""}`}>
          <StatusCards summary={statusSummary} />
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
