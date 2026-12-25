/**
 * chatbotApi.ts
 *
 * Thin wrapper around the floodfyp-chatbot-agent HTTP API.
 *
 * Endpoint: POST /chat
 * Auth:     Cognito JWT id-token in Authorization header (Bearer)
 * Request:  { message: string }
 * Response: { reply: string }
 */

import { IS_MOCK_MODE } from "@/services/mockMode";
import { mockChatReply } from "./mock/backend";

const CHATBOT_API_URL = import.meta.env.VITE_CHATBOT_API_URL || "";

export interface ChatbotResponse {
  reply: string;
}

export class ChatbotApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.name = "ChatbotApiError";
  }
}

/**
 * Send a message to the chatbot agent and return the reply.
 *
 * @param message   The user's message text.
 * @param idToken   A valid Cognito id-token (from `useAuth().getIdToken()`).
 * @throws          {ChatbotApiError} on non-2xx responses.
 */
export async function sendChatMessage(
  message: string,
  idToken: string
): Promise<ChatbotResponse> {
  if (IS_MOCK_MODE) return mockChatReply(message);
  const response = await fetch(`${CHATBOT_API_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ message }),
  });

  if (!response.ok) {
    let errorMessage = `Chat API error: ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) errorMessage = body.message;
    } catch {
      // ignore JSON parse error, keep generic message
    }
    throw new ChatbotApiError(errorMessage, response.status);
  }

  return response.json() as Promise<ChatbotResponse>;
}
