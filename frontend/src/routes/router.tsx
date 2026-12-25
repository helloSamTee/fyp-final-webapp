import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { FloodMap } from "@/components/map/FloodMap";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { ReportPage } from "@/components/report/ReportPage";
import { AlertsPage } from "@/components/alerts/AlertsPage";
import { ChatbotPage } from "@/components/chatbot/ChatbotPage";
import { NotFoundPage } from "@/components/layout/NotFoundPage";
import { AuthCallbackPage } from "@/components/auth/AuthCallbackPage";

/**
 * Wrapper that constrains non-map pages to max-w-7xl with padding.
 */
function ConstrainedLayout() {
  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
      <Outlet />
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/auth/callback",
    element: <AuthCallbackPage />,
  },
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/map" replace /> },
      // Map is full-width (no max-w constraint)
      { path: "map", element: <FloodMap /> },
      // Other pages are constrained
      {
        element: <ConstrainedLayout />,
        children: [
          { path: "dashboard", element: <Dashboard /> },
          { path: "report", element: <ReportPage /> },
          { path: "alerts", element: <AlertsPage /> },
          { path: "chatbot", element: <ChatbotPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
