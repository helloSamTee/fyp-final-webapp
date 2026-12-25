import { useState } from "react";
import { Shield, Globe, Clock } from "lucide-react";
import { useFloodData } from "@/hooks/useFloodData";
import { useI18n } from "@/hooks/useI18n";
import { useAuth } from "@/hooks/useAuth";
import type { SeverityLevel } from "@/lib/types";

function formatLastSynced(isoString: string): string {
  if (!isoString) return "--:--";
  try {
    const date = new Date(isoString);
      return new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true, 
      }).format(date);
    } catch (error) {
      return "--:--";
    }
}

function getThreatLevelLabel(level: SeverityLevel): string {
  const labels: Record<SeverityLevel, string> = {
    normal: "Normal",
    alert: "Alert",
    confirmed: "Confirmed",
  };
  return labels[level];
}

function getThreatBadgeClasses(level: SeverityLevel): string {
  const colorMap: Record<SeverityLevel, string> = {
    normal: "bg-green-600 text-white",
    alert: "bg-amber-500 text-white",
    confirmed: "bg-red-600 text-white",
  };
  return colorMap[level];
}

export function Header() {
  const { threatLevel, lastSynced } = useFloodData();
  const { t, language, setLanguage } = useI18n();
  const { user, isLoading, isAuthenticated, signIn, signOut, signInError, clearSignInError } = useAuth();
  const [showAvatar, setShowAvatar] = useState(true);

  const handleLanguageToggle = () => {
    setLanguage(language === "en" ? "ms" : "en");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-[1000] bg-[#0f172a] text-white">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 md:px-6 md:py-2">
        {/* Left: Branding */}
        <div className="flex items-center gap-2 shrink-0">
          <h1 className="text-sm font-bold tracking-wide text-white drop-shadow-sm md:text-xl" style={{ color: '#ffffff' }}>
            {t("header.title")}
          </h1>
        </div>

        {/* Right: Info items */}
        <div className="flex items-center gap-1.5 md:gap-3 overflow-x-auto">
          {/* National Threat Level */}
          <div className="flex items-center gap-1 shrink-0">
            <Shield className="h-3.5 w-3.5 md:h-4 md:w-4 text-slate-300" aria-hidden="true" />
            <span
              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] md:text-xs font-semibold ${getThreatBadgeClasses(threatLevel)}`}
              role="status"
              aria-label={`${t("header.threatLevel")}: ${getThreatLevelLabel(threatLevel)}`}
            >
              {getThreatLevelLabel(threatLevel)}
            </span>
          </div>

          {/* Last Synced - hidden on very small screens */}
          <div className="hidden sm:flex items-center gap-1.5 text-sm text-slate-300 shrink-0">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>
              {t("header.lastSynced")}: {formatLastSynced(lastSynced)}
            </span>
          </div>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={handleLanguageToggle}
            className="flex h-8 w-8 md:min-h-11 md:min-w-11 items-center justify-center gap-1 rounded-md text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shrink-0"
            aria-label={`${t("language.toggle")}: ${language === "en" ? t("language.en") : t("language.ms")}`}
          >
            <Globe className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
            <span className="text-xs md:text-sm">{language === "en" ? "EN" : "MS"}</span>
          </button>

          {/* Auth Controls */}
          {!isLoading && (
            <>
              {isAuthenticated ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  {user?.picture && showAvatar && (
                    <img
                      src={user.picture}
                      alt=""
                      className="h-6 w-6 md:h-8 md:w-8 rounded-full"
                      onError={() => setShowAvatar(false)}
                    />
                  )}
                  <span className="hidden text-sm text-slate-200 sm:inline">
                    {user?.name || user?.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="flex h-8 items-center justify-center rounded-md px-1.5 md:px-2 text-xs md:text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Log Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={signIn}
                  className="flex h-8 items-center justify-center rounded-md px-1.5 md:px-2 text-xs md:text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Sign-in error banner (Req 2.5, 7.5) */}
      {signInError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 bg-red-900/80 px-4 py-2 text-sm text-red-100"
        >
          <p>{signInError.message}</p>
          <button
            type="button"
            onClick={clearSignInError}
            className="shrink-0 rounded px-2 py-1 text-xs font-medium text-red-100 hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="Dismiss error"
          >
            Dismiss
          </button>
        </div>
      )}
    </header>
  );
}
