import { useContext } from "react";
import { FloodDataContext, type FloodDataContextValue } from "@/contexts/FloodDataContext";

export function useFloodData(): FloodDataContextValue {
  const context = useContext(FloodDataContext);
  if (!context) {
    throw new Error("useFloodData must be used within a FloodDataProvider");
  }
  return context;
}
