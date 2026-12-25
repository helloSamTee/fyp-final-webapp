/**
 * WebSocket Service — Singleton connection manager for real-time flood data.
 *
 * Manages a single WebSocket connection to the API Gateway WebSocket API.
 * Components subscribe to specific message types via event listeners.
 *
 * Message types from the server:
 * - "new_social_post"   → new social media post inserted into DynamoDB
 * - "new_user_report"   → new user report inserted into DynamoDB
 * - "new_decision"      → new hourly flood decision inserted into DynamoDB
 * - "new_hourly_stats"  → updated hourly stats available
 * - "pong"              → keep-alive response
 */

export type RealtimeMessageType =
  | "new_social_post"
  | "new_user_report"
  | "new_decision"
  | "new_hourly_stats"
  | "pong";

export interface RealtimeMessage {
  type: RealtimeMessageType;
  district_id?: string;
  data: unknown;
}

type MessageHandler = (message: RealtimeMessage) => void;

import { IS_MOCK_MODE } from "@/services/mockMode";

const WS_URL = import.meta.env.VITE_WEBSOCKET_URL as string | undefined;

// Reconnection config
const INITIAL_RECONNECT_DELAY = 2000;
const MAX_RECONNECT_DELAY = 30000;
const PING_INTERVAL = 4 * 60 * 1000; // 4 min (API GW disconnects idle after ~10 min)

class WebSocketService {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<MessageHandler>> = new Map();
  private globalListeners: Set<MessageHandler> = new Set();
  private reconnectDelay = INITIAL_RECONNECT_DELAY;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private _connected = false;
  private _districtId: string | null = null;
  private connectionListeners: Set<(connected: boolean) => void> = new Set();

  get connected(): boolean {
    return this._connected;
  }

  /**
   * Connect to the WebSocket server.
   * Optionally filter by district_id (pass null for all districts).
   */
  connect(districtId?: string | null): void {
    if (IS_MOCK_MODE) return; // no real-time connection in mock mode
    if (!WS_URL) {
      console.warn("[WebSocket] VITE_WEBSOCKET_URL not configured, skipping connection");
      return;
    }

    // If already connected with the same district filter, skip
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this._districtId === (districtId ?? null)) {
      return;
    }

    // Close existing connection if switching district
    if (this.ws) {
      this.ws.close(1000, "Reconnecting with new filter");
    }

    this._districtId = districtId ?? null;
    const url = this._districtId
      ? `${WS_URL}?district_id=${encodeURIComponent(this._districtId)}`
      : WS_URL;

    try {
      this.ws = new WebSocket(url);
    } catch (e) {
      console.error("[WebSocket] Failed to create connection:", e);
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      console.log("[WebSocket] Connected");
      this._connected = true;
      this.reconnectDelay = INITIAL_RECONNECT_DELAY;
      this.notifyConnectionListeners(true);
      this.startPing();
    };

    this.ws.onmessage = (event) => {
      try {
        const message: RealtimeMessage = JSON.parse(event.data);
        this.dispatch(message);
      } catch (e) {
        console.warn("[WebSocket] Failed to parse message:", e);
      }
    };

    this.ws.onclose = (event) => {
      console.log("[WebSocket] Disconnected:", event.code, event.reason);
      this._connected = false;
      this.notifyConnectionListeners(false);
      this.stopPing();

      // Don't reconnect on intentional close
      if (event.code !== 1000) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = (error) => {
      console.error("[WebSocket] Error:", error);
      // onclose will fire after this, triggering reconnect
    };
  }

  /**
   * Disconnect and stop reconnection attempts.
   */
  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopPing();

    if (this.ws) {
      this.ws.close(1000, "Manual disconnect");
      this.ws = null;
    }
    this._connected = false;
    this.notifyConnectionListeners(false);
  }

  /**
   * Subscribe to updates for district dynamically (without reconnecting).
   * Sends a "subscribe" action over the existing connection.
   */
  subscribe(districtId: string | null): void {
    this._districtId = districtId;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      if (districtId) {
        this.ws.send(JSON.stringify({ action: "subscribe", district_id: districtId }));
      } else {
        this.ws.send(JSON.stringify({ action: "unsubscribe" }));
      }
    }
  }

  /**
   * Listen for a specific message type.
   */
  on(type: RealtimeMessageType, handler: MessageHandler): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(handler);

    return () => {
      this.listeners.get(type)?.delete(handler);
    };
  }

  /**
   * Listen for all messages regardless of type.
   */
  onAny(handler: MessageHandler): () => void {
    this.globalListeners.add(handler);
    return () => {
      this.globalListeners.delete(handler);
    };
  }

  /**
   * Listen for connection state changes.
   */
  onConnectionChange(handler: (connected: boolean) => void): () => void {
    this.connectionListeners.add(handler);
    return () => {
      this.connectionListeners.delete(handler);
    };
  }

  // --- Private ---

  private dispatch(message: RealtimeMessage): void {
    // Type-specific listeners
    const handlers = this.listeners.get(message.type);
    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(message);
        } catch (e) {
          console.error("[WebSocket] Handler error:", e);
        }
      }
    }

    // Global listeners
    for (const handler of this.globalListeners) {
      try {
        handler(message);
      } catch (e) {
        console.error("[WebSocket] Global handler error:", e);
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;

    console.log(`[WebSocket] Reconnecting in ${this.reconnectDelay}ms...`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect(this._districtId);
    }, this.reconnectDelay);

    // Exponential backoff
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, MAX_RECONNECT_DELAY);
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ action: "ping" }));
      }
    }, PING_INTERVAL);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private notifyConnectionListeners(connected: boolean): void {
    for (const listener of this.connectionListeners) {
      listener(connected);
    }
  }
}

// Export a singleton instance
export const wsService = new WebSocketService();
