import { useState, useRef, useEffect, useCallback } from "react";
import { Bot, Send, User, AlertCircle, LogIn, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/hooks/useI18n";
import { sendChatMessage, ChatbotApiError } from "@/services/chatbotApi";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type MessageRole = "assistant" | "user";

interface Message {
  id: string;
  role: MessageRole;
  content: string;
  /** ISO timestamp */
  timestamp: string;
}

// ---------------------------------------------------------------------------
// Helper: generate a unique id
// ---------------------------------------------------------------------------

let _idCounter = 0;
function genId(): string {
  return `msg-${Date.now()}-${++_idCounter}`;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex items-end gap-2",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-full",
          isUser ? "bg-teal-600" : "bg-gray-200"
        )}
        aria-hidden="true"
      >
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Bot className="w-4 h-4 text-teal-700" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words",
          isUser
            ? "bg-teal-600 text-white rounded-br-sm"
            : "bg-gray-100 text-gray-800 rounded-bl-sm"
        )}
      >
        {message.content}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <div
        className="flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-full bg-gray-200"
        aria-hidden="true"
      >
        <Bot className="w-4 h-4 text-teal-700" />
      </div>
      <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export function ChatbotPage() {
  const { t } = useI18n();
  const { isAuthenticated, isLoading: authLoading, signIn, getIdToken } = useAuth();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: genId(),
      role: "assistant",
      content: t("chatbot.greeting"),
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleSend = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isSending) return;

      setError(null);
      setInputValue("");

      // Append the user's message immediately
      const userMsg: Message = {
        id: genId(),
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);

      try {
        const idToken = await getIdToken();
        if (!idToken) {
          setError(t("chatbot.errorUnauthorized"));
          setIsSending(false);
          return;
        }

        const { reply } = await sendChatMessage(trimmed, idToken);

        const assistantMsg: Message = {
          id: genId(),
          role: "assistant",
          content: reply,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        if (err instanceof ChatbotApiError && err.statusCode === 401) {
          setError(t("chatbot.errorUnauthorized"));
        } else {
          setError(t("chatbot.error"));
        }
      } finally {
        setIsSending(false);
        // Re-focus input after send
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    },
    [isSending, getIdToken, t]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Send on Enter (no shift). Allow Shift+Enter for newline.
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend(inputValue);
    }
  };

  const suggestedQuestions = [
    t("chatbot.suggestion.currentStatus"),
    t("chatbot.suggestion.klangForecast"),
    t("chatbot.suggestion.mySubscriptions"),
    t("chatbot.suggestion.subscribePJ"),
  ];

  // ---------------------------------------------------------------------------
  // Auth gate: show sign-in prompt if not authenticated
  // ---------------------------------------------------------------------------

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-teal-50 flex items-center justify-center">
          <Bot className="w-8 h-8 text-teal-600" />
        </div>
        <h2 className="text-lg font-semibold text-gray-800">{t("chatbot.title")}</h2>
        <p className="text-sm text-gray-500 max-w-xs">{t("chatbot.signInRequired")}</p>
        <button
          onClick={signIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <LogIn className="w-4 h-4" />
          {t("chatbot.signIn")}
        </button>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Authenticated chat UI
  // ---------------------------------------------------------------------------

  const showSuggestions = messages.length === 1; // only the greeting shown

  return (
    <div className="flex flex-col h-[calc(100dvh-theme(spacing.28))] md:h-[calc(100dvh-theme(spacing.36))] max-w-3xl mx-auto w-full">
      {/* Page heading */}
      <div className="px-4 pt-4 pb-2 border-b bg-white">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center flex-shrink-0">
            <Bot className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-gray-900 leading-tight">
              {t("chatbot.title")}
            </h1>
            <p className="text-xs text-gray-500 leading-tight">{t("chatbot.subtitle")}</p>
          </div>
        </div>
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-white">
        {messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} />
        ))}

        {isSending && <TypingIndicator />}

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
            <button
              className="ml-auto text-xs underline hover:no-underline"
              onClick={() => setError(null)}
            >
              {t("common.close")}
            </button>
          </div>
        )}

        {/* Suggested questions (shown only when conversation is fresh) */}
        {showSuggestions && !isSending && (
          <div className="pt-2">
            <p className="text-xs text-gray-400 mb-2">{t("chatbot.suggestedQuestions")}</p>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  onClick={() => void handleSend(q)}
                  className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs text-teal-700 hover:bg-teal-100 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Invisible scroll anchor */}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t bg-white px-4 py-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("chatbot.placeholder")}
            disabled={isSending}
            aria-label={t("chatbot.placeholder")}
            className={cn(
              "flex-1 resize-none rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm leading-snug",
              "placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent",
              "disabled:opacity-50 max-h-32 overflow-y-auto"
            )}
            style={{ fieldSizing: "content" } as React.CSSProperties}
          />
          <button
            onClick={() => void handleSend(inputValue)}
            disabled={!inputValue.trim() || isSending}
            aria-label={t("chatbot.send")}
            className={cn(
              "flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-xl transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600",
              inputValue.trim() && !isSending
                ? "bg-teal-600 hover:bg-teal-700 text-white"
                : "bg-gray-100 text-gray-300 cursor-not-allowed"
            )}
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
