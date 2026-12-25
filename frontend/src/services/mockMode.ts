/**
 * Single source of truth for mock mode.
 * When VITE_USE_MOCK=true, no request is sent to any backend service
 * (REST APIs, WebSocket, Cognito, push). All data comes from services/mock.
 */
export const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === "true";
