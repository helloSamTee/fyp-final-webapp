import { mockDataService } from "./mock";
import type { MockDataService } from "./mock";
import { IS_MOCK_MODE } from "@/services/mockMode";

export { IS_MOCK_MODE };
export type DataService = MockDataService;

// Every backend-facing module (decisionsApi, reportApi, auth, websocket, ...)
// checks IS_MOCK_MODE itself and falls back to services/mock.
// Replace with liveDataService here once the backend data service exists.
export const dataService: DataService = mockDataService;
