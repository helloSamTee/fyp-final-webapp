import { mockDataService } from "./mock";
import type { MockDataService } from "./mock";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export type DataService = MockDataService;

export const dataService: DataService = USE_MOCK
  ? mockDataService
  : mockDataService;
// Replace second mockDataService with liveDataService when backend is ready
