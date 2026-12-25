import { Link, useLocation } from "react-router-dom";
import { Map, BarChart3, FileText, Bell, Bot } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useI18n } from "@/hooks/useI18n";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const tabs = [
  { path: ROUTES.MAP, labelKey: "nav.map", icon: Map },
  { path: ROUTES.DASHBOARD, labelKey: "nav.dashboard", icon: BarChart3 },
  { path: ROUTES.REPORT, labelKey: "nav.report", icon: FileText },
  { path: ROUTES.ALERTS, labelKey: "nav.alerts", icon: Bell },
  { path: ROUTES.CHATBOT, labelKey: "nav.chatbot", icon: Bot },
] as const;

export function TabNavigation() {
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const { t } = useI18n();

  if (isMobile) {
    return (
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 border-t bg-white pb-[env(safe-area-inset-bottom)]"
        aria-label="Main navigation"
      >
        <ul className="flex items-center justify-around">
          {tabs.map((tab) => {
            const isActive = pathname === tab.path;
            const Icon = tab.icon;
            return (
              <li key={tab.path} className="flex-1">
                <Link
                  to={tab.path}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] transition-colors",
                    isActive
                      ? "text-teal-700 font-semibold"
                      : "text-gray-500 hover:text-gray-700"
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      isActive ? "text-teal-700" : "text-gray-400"
                    )}
                  />
                  <span className="truncate max-w-full">{t(tab.labelKey)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav
      className="sticky top-0 z-40 border-b bg-white overflow-x-auto"
      aria-label="Main navigation"
    >
      <ul className="flex items-center gap-1 px-4 min-w-max">
        {tabs.map((tab) => {
          const isActive = pathname === tab.path;
          const Icon = tab.icon;
          return (
            <li key={tab.path}>
              <Link
                to={tab.path}
                className={cn(
                  "flex min-h-11 min-w-11 items-center gap-2 px-4 py-2 text-sm font-medium transition-colors border-b-2 whitespace-nowrap",
                  isActive
                    ? "border-teal-700 text-teal-700"
                    : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className="h-4 w-4" />
                <span>{t(tab.labelKey)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
