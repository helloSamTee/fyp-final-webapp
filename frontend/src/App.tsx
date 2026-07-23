import { RouterProvider } from "react-router-dom";
import { router } from "@/routes/router";
import { AuthProvider } from "@/contexts/AuthContext";
import { I18nProvider } from "@/contexts/I18nContext";
import { FloodDataProvider } from "@/contexts/FloodDataContext";
import { MapLayerProvider } from "@/contexts/MapLayerContext";
import { Toaster } from "@/components/ui/sonner";

export default function App() {
  return (
    <AuthProvider>
      <I18nProvider>
        <FloodDataProvider>
          <MapLayerProvider>
            <RouterProvider router={router} />
            <Toaster />
          </MapLayerProvider>
        </FloodDataProvider>
      </I18nProvider>
    </AuthProvider>
  );
}
