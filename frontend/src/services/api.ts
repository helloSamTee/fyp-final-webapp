import type { ApiResult } from "@/lib/types";
import { IS_MOCK_MODE } from "@/services/mockMode";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

interface RequestOptions {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  timeout?: number;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResult<T>> {
  const { method = "GET", body, timeout = 15000 } = options;
  if (IS_MOCK_MODE) {
    return {
      success: false,
      error: { code: "MOCK_MODE", message: "Backend API is disabled in mock mode" },
    };
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        success: false,
        error: {
          code: `HTTP_${response.status}`,
          message: `Request failed with status ${response.status}`,
          statusCode: response.status,
        },
      };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === "AbortError") {
      return {
        success: false,
        error: { code: "TIMEOUT", message: "Request timed out" },
      };
    }
    return {
      success: false,
      error: { code: "NETWORK_ERROR", message: "Network connection failed" },
    };
  }
}
