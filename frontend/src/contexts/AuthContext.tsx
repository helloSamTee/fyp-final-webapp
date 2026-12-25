import {
  createContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import type {
  AuthContextValue,
  AuthError,
  AuthState,
  AuthUser,
  AuthResult,
  CognitoTokens,
} from "@/lib/auth-types";
import {
  getStoredTokens,
  persistTokens,
  clearTokens,
  decodeIdToken,
  refreshSession,
  initiateLogin,
  handleCallback as authHandleCallback,
  signOut as authSignOut,
  createMockTokens,
} from "@/services/auth";
import { IS_MOCK_MODE } from "@/services/mockMode";

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

/** Proactive refresh fires 5 minutes before the 1-hour expiry (~55 min). */
const PROACTIVE_REFRESH_BUFFER_MS = 5 * 60 * 1000;

/** Maximum time to wait for session initialization before falling back to unauthenticated. */
const INIT_TIMEOUT_MS = 10_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({ status: "loading" });
  const [signInError, setSignInError] = useState<AuthError | null>(null);

  // Ref for the proactive refresh timer so we can clear it on unmount or sign-out
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Single in-flight refresh promise deduplication (Req 5.5)
  const inflightRefreshRef = useRef<Promise<CognitoTokens | null> | null>(null);

  // Use a ref for performRefresh to break circular dependency with scheduleProactiveRefresh
  const performRefreshRef = useRef<(refreshToken: string) => Promise<CognitoTokens | null>>(
    async () => null
  );

  /**
   * Schedule a proactive token refresh at ~55 min mark before expiry.
   */
  const scheduleProactiveRefresh = useCallback((tokens: CognitoTokens) => {
    // Clear any existing timer
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }

    const timeUntilExpiry = tokens.expiresAt - Date.now();
    const refreshDelay = timeUntilExpiry - PROACTIVE_REFRESH_BUFFER_MS;

    if (refreshDelay <= 0) {
      // Token is already within the refresh window or expired, refresh now
      void performRefreshRef.current(tokens.refreshToken);
      return;
    }

    refreshTimerRef.current = setTimeout(() => {
      void performRefreshRef.current(tokens.refreshToken);
    }, refreshDelay);
  }, []);

  /**
   * Perform a token refresh with single in-flight deduplication.
   * Returns new tokens on success, null on failure.
   */
  const performRefresh = useCallback(
    async (refreshToken: string): Promise<CognitoTokens | null> => {
      // Deduplicate: if a refresh is already in flight, reuse it
      if (inflightRefreshRef.current) {
        return inflightRefreshRef.current;
      }

      const refreshPromise = refreshSession(refreshToken);
      inflightRefreshRef.current = refreshPromise;

      try {
        const newTokens = await refreshPromise;

        if (newTokens) {
          // Atomic state transition: persist then update state
          persistTokens(newTokens);
          const user = decodeIdToken(newTokens.idToken);
          setAuthState({ status: "authenticated", user, tokens: newTokens });
          scheduleProactiveRefresh(newTokens);
          return newTokens;
        } else {
          // Refresh failed: transition to unauthenticated
          clearTokens();
          setAuthState({ status: "unauthenticated" });
          if (refreshTimerRef.current) {
            clearTimeout(refreshTimerRef.current);
            refreshTimerRef.current = null;
          }
          return null;
        }
      } finally {
        inflightRefreshRef.current = null;
      }
    },
    [scheduleProactiveRefresh]
  );

  // Keep the ref in sync with the latest performRefresh
  useEffect(() => {
    performRefreshRef.current = performRefresh;
  }, [performRefresh]);

  /**
   * Initialize auth state from stored tokens on mount.
   */
  useEffect(() => {
    let cancelled = false;
    let initTimer: ReturnType<typeof setTimeout> | null = null;

    async function initialize() {
      try {
        const tokens = getStoredTokens();

        if (!tokens) {
          if (!cancelled) {
            setAuthState({ status: "unauthenticated" });
          }
          return;
        }

        // Validate token structure
        if (
          !tokens.accessToken ||
          !tokens.idToken ||
          !tokens.refreshToken ||
          !tokens.expiresAt
        ) {
          clearTokens();
          if (!cancelled) {
            setAuthState({ status: "unauthenticated" });
          }
          return;
        }

        // Token still valid
        if (tokens.expiresAt > Date.now()) {
          try {
            const user = decodeIdToken(tokens.idToken);
            if (!cancelled) {
              setAuthState({ status: "authenticated", user, tokens });
              scheduleProactiveRefresh(tokens);
            }
          } catch {
            // Malformed token - clear and go unauthenticated
            clearTokens();
            if (!cancelled) {
              setAuthState({ status: "unauthenticated" });
            }
          }
          return;
        }

        // Token expired but refresh_token available - attempt silent refresh
        if (tokens.refreshToken) {
          const newTokens = await refreshSession(tokens.refreshToken);
          if (cancelled) return;

          if (newTokens) {
            try {
              persistTokens(newTokens);
              const user = decodeIdToken(newTokens.idToken);
              setAuthState({ status: "authenticated", user, tokens: newTokens });
              scheduleProactiveRefresh(newTokens);
            } catch {
              clearTokens();
              setAuthState({ status: "unauthenticated" });
            }
          } else {
            clearTokens();
            setAuthState({ status: "unauthenticated" });
          }
          return;
        }

        // No refresh token available
        clearTokens();
        if (!cancelled) {
          setAuthState({ status: "unauthenticated" });
        }
      } catch {
        // Any unexpected error during initialization
        clearTokens();
        if (!cancelled) {
          setAuthState({ status: "unauthenticated" });
        }
      }
    }

    // Safety timeout: resolve loading within 10 seconds (Req 8.5)
    initTimer = setTimeout(() => {
      if (!cancelled) {
        setAuthState((current) => {
          if (current.status === "loading") {
            clearTokens();
            return { status: "unauthenticated" };
          }
          return current;
        });
      }
    }, INIT_TIMEOUT_MS);

    void initialize();

    return () => {
      cancelled = true;
      if (initTimer) {
        clearTimeout(initTimer);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup proactive refresh timer on unmount
  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  /**
   * Sign in: redirect to Cognito Hosted UI (Req 2.1-2.4)
   * If Web Crypto API or sessionStorage is unavailable, sets signInError. (Req 2.5, 7.5)
   */
  const signIn = useCallback(() => {
    setSignInError(null);
    if (IS_MOCK_MODE) {
      // Mock mode: sign in instantly as a fake user, no Cognito redirect
      const tokens = createMockTokens();
      persistTokens(tokens);
      setAuthState({ status: "authenticated", user: decodeIdToken(tokens.idToken), tokens });
      scheduleProactiveRefresh(tokens);
      return;
    }
    void initiateLogin().then((result) => {
      if (result.success === false) {
        setSignInError(result.error);
      }
    });
  }, [scheduleProactiveRefresh]);

  /**
   * Sign out: clear tokens and redirect to Cognito logout (Req 6.1-6.4)
   * Safe to call when already unauthenticated (no error, no redirect).
   */
  const signOut = useCallback(async (): Promise<void> => {
    // Clear proactive refresh timer
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }

    // Clear in-flight refresh
    inflightRefreshRef.current = null;

    const wasAuthenticated = authState.status === "authenticated";

    // Atomic transition: clear tokens first, then update state
    clearTokens();
    setAuthState({ status: "unauthenticated" });

    // Only redirect to Cognito logout if the user was actually authenticated (Req 6.2, 6.3)
    if (wasAuthenticated) {
      authSignOut();
    }
  }, [authState.status]);

  /**
   * Get a valid ID token for API authorization, refreshing if needed. Never throws. (Req 5.4)
   * Note: Uses idToken because API Gateway Cognito authorizer validates ID tokens
   * and populates requestContext.authorizer.claims from the ID token payload.
   */
  const getIdToken = useCallback(async (): Promise<string | null> => {
    try {
      if (authState.status !== "authenticated" || !authState.tokens) {
        return null;
      }

      const { tokens } = authState;

      // 2. Guard against missing refresh tokens early
      if (!tokens.idToken) {
        return null;
      }

      // Token still valid (with buffer)
      if (tokens.expiresAt > Date.now() + 60_000) {
        return tokens.idToken;
      }

      // Token expired or about to expire - refresh
      const newTokens = await performRefresh(tokens.refreshToken);
      if (newTokens) {
        return newTokens.idToken;
      }

      return null;
    } catch (error){
      // Never throws (Req 5.4)
      console.error("Token refresh failed:", error);
      return null;
    }
  }, [authState, performRefresh]);

  /**
   * Handle OAuth callback: exchange code for tokens. (Req 3.1-3.6)
   */
  const handleCallback = useCallback(
    async (code: string): Promise<AuthResult> => {
      const result = await authHandleCallback(code);

      if (result.success) {
        // Read the newly persisted tokens and update state
        const tokens = getStoredTokens();
        if (tokens) {
          try {
            const user = decodeIdToken(tokens.idToken);
            setAuthState({ status: "authenticated", user, tokens });
            scheduleProactiveRefresh(tokens);
          } catch {
            clearTokens();
            setAuthState({ status: "unauthenticated" });
            return {
              success: false,
              error: {
                code: "OAUTH_CODE_EXCHANGE_FAILED",
                message: "Failed to decode user identity from tokens.",
              },
            };
          }
        }
      }

      return result;
    },
    [scheduleProactiveRefresh]
  );

  // Derive convenience values from state
  const user: AuthUser | null =
    authState.status === "authenticated" ? authState.user : null;
  const isLoading = authState.status === "loading";
  const isAuthenticated = authState.status === "authenticated";

  const clearSignInError = useCallback(() => {
    setSignInError(null);
  }, []);

  const contextValue: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated,
    signIn,
    signOut,
    getIdToken,
    handleCallback,
    signInError,
    clearSignInError,
  };

  return (
    <AuthContext value={contextValue}>
      {children}
    </AuthContext>
  );
}
