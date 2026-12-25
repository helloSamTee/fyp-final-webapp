import type { AuthResult, AuthUser, CognitoTokens } from "../lib/auth-types";
import { COGNITO_CONFIG } from "../lib/auth-types";

import { IS_MOCK_MODE } from "./mockMode";

const STORAGE_KEY = "banjir-auth-tokens";
const PKCE_VERIFIER_KEY = "banjir-pkce-verifier";
const RETURN_PATH_KEY = "banjir-return-path";

// RFC 7636 unreserved character set: A-Z, a-z, 0-9, -, ., _, ~
const UNRESERVED_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

/**
 * Check if the Web Crypto API (crypto.subtle) is available.
 * Required for PKCE SHA-256 generation. (Requirement 2.5)
 */
export function isWebCryptoAvailable(): boolean {
  try {
    return (
      typeof crypto !== "undefined" &&
      typeof crypto.subtle !== "undefined" &&
      typeof crypto.subtle.digest === "function"
    );
  } catch {
    return false;
  }
}

/**
 * Check if sessionStorage is available and writable. (Requirement 7.5)
 */
export function isSessionStorageAvailable(): boolean {
  const testKey = "__banjir_storage_test__";
  try {
    sessionStorage.setItem(testKey, "1");
    sessionStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generate a PKCE code_verifier (128 chars) and base64url-encoded SHA-256 code_challenge.
 */
export async function generatePKCE(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
}> {
  // Generate 128 cryptographically random characters from the unreserved set
  const randomValues = new Uint8Array(128);
  crypto.getRandomValues(randomValues);

  let codeVerifier = "";
  for (let i = 0; i < 128; i++) {
    codeVerifier += UNRESERVED_CHARS[randomValues[i] % UNRESERVED_CHARS.length];
  }

  // Compute SHA-256 hash of the code_verifier
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);

  // Base64url encode the hash
  const hashArray = new Uint8Array(hashBuffer);
  let base64 = "";
  for (const byte of hashArray) {
    base64 += String.fromCharCode(byte);
  }
  const codeChallenge = btoa(base64)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return { codeVerifier, codeChallenge };
}

/**
 * Initiate the OAuth2 login flow by storing PKCE verifier and redirecting to Cognito Hosted UI.
 * Returns an AuthResult indicating success or a specific error if preconditions fail.
 */
export async function initiateLogin(): Promise<AuthResult> {
  // Mock mode: skip Cognito entirely; AuthContext signs in with mock tokens.
  if (IS_MOCK_MODE) return { success: true };

  // Check Web Crypto API availability (Requirement 2.5)
  if (!isWebCryptoAvailable()) {
    return {
      success: false,
      error: {
        code: "BROWSER_INCOMPATIBLE",
        message:
          "Secure sign-in is not supported in this browser. Please use a modern browser that supports the Web Crypto API.",
      },
    };
  }

  // Check sessionStorage availability (Requirement 7.5)
  if (!isSessionStorageAvailable()) {
    return {
      success: false,
      error: {
        code: "STORAGE_UNAVAILABLE",
        message:
          "Browser storage is required for secure sign-in. Please enable cookies and site data, or try a different browser.",
      },
    };
  }

  const { codeVerifier, codeChallenge } = await generatePKCE();

  // Store code_verifier in sessionStorage for the callback
  sessionStorage.setItem(PKCE_VERIFIER_KEY, codeVerifier);

  // Store current path for post-login navigation
  sessionStorage.setItem(RETURN_PATH_KEY, window.location.pathname);

  // Build Cognito authorize URL
  const params = new URLSearchParams({
    response_type: "code",
    client_id: COGNITO_CONFIG.clientId,
    redirect_uri: COGNITO_CONFIG.redirectUri,
    scope: COGNITO_CONFIG.scopes.join(" "),
    identity_provider: COGNITO_CONFIG.identityProvider,
    code_challenge_method: "S256",
    code_challenge: codeChallenge,
  });

  const authorizeUrl = `https://${COGNITO_CONFIG.hostedUiDomain}/oauth2/authorize?${params}`;

  window.location.assign(authorizeUrl);
  return { success: true };
}

/**
 * Handle the OAuth2 callback by exchanging the authorization code for tokens.
 */
export async function handleCallback(code: string): Promise<AuthResult> {
  if (IS_MOCK_MODE) {
    persistTokens(createMockTokens());
    return { success: true };
  }

  const codeVerifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);

  if (!codeVerifier) {
    return {
      success: false,
      error: {
        code: "OAUTH_STATE_MISMATCH",
        message:
          "Authentication session expired. Please try signing in again.",
      },
    };
  }

  const tokenUrl = `https://${COGNITO_CONFIG.hostedUiDomain}/oauth2/token`;

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: COGNITO_CONFIG.clientId,
    redirect_uri: COGNITO_CONFIG.redirectUri,
    code,
    code_verifier: codeVerifier,
  });

  let response: Response;
  try {
    response = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } catch {
    // Clean up PKCE verifier even on failure
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);
    return {
      success: false,
      error: {
        code: "NETWORK_ERROR",
        message:
          "Network connection failed. Please check your connection and try again.",
      },
    };
  }

  if (!response.ok) {
    // Clean up PKCE verifier on failure
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);
    const errorData = await response.json().catch(() => ({}));
    return {
      success: false,
      error: {
        code: "OAUTH_CODE_EXCHANGE_FAILED",
        message:
          (errorData as { error_description?: string }).error_description ??
          "Token exchange failed. Please try signing in again.",
      },
    };
  }

  const data = (await response.json()) as {
    access_token: string;
    id_token: string;
    refresh_token: string;
    expires_in: number;
  };

  const tokens: CognitoTokens = {
    accessToken: data.access_token,
    idToken: data.id_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  persistTokens(tokens);

  // Clean up PKCE verifier after successful exchange
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);

  return { success: true };
}

/**
 * Refresh the session using a refresh token. Returns new tokens or null on failure.
 */
export async function refreshSession(
  refreshToken: string
): Promise<CognitoTokens | null> {
  if (IS_MOCK_MODE) return createMockTokens();

  const tokenUrl = `https://${COGNITO_CONFIG.hostedUiDomain}/oauth2/token`;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: COGNITO_CONFIG.clientId,
    refresh_token: refreshToken,
  });

  let response: Response;
  try {
    response = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } catch {
    return null;
  }

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    access_token: string;
    id_token: string;
    expires_in: number;
  };

  // Cognito does not rotate refresh tokens, so we keep the original
  return {
    accessToken: data.access_token,
    idToken: data.id_token,
    refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

/**
 * Sign out by clearing tokens and redirecting to Cognito logout endpoint.
 */
export function signOut(): void {
  clearTokens();
  if (IS_MOCK_MODE) return; // no Cognito logout redirect in mock mode


  const params = new URLSearchParams({
    client_id: COGNITO_CONFIG.clientId,
    logout_uri: COGNITO_CONFIG.logoutUri,
  });

  const logoutUrl = `https://${COGNITO_CONFIG.hostedUiDomain}/logout?${params}`;
  window.location.assign(logoutUrl);
}

/**
 * Decode the JWT ID token payload to extract user profile claims.
 * Throws if the token is malformed or cannot be decoded (Requirement 4.6, 12.4).
 */
export function decodeIdToken(idToken: string): AuthUser {
  if (!idToken || typeof idToken !== "string") {
    throw new Error("Invalid token: token is empty or not a string");
  }

  const segments = idToken.split(".");
  if (segments.length < 2 || !segments[1]) {
    throw new Error("Invalid token: does not have expected JWT structure");
  }

  const payload = segments[1];

  // Base64url decode: replace URL-safe chars, add padding, then atob
  let base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padding = base64.length % 4;
  if (padding) {
    base64 += "=".repeat(4 - padding);
  }

  let jsonStr: string;
  try {
    jsonStr = atob(base64);
  } catch {
    throw new Error("Invalid token: payload is not valid base64");
  }

  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(jsonStr) as Record<string, unknown>;
  } catch {
    throw new Error("Invalid token: payload is not valid JSON");
  }

  if (typeof claims !== "object" || claims === null) {
    throw new Error("Invalid token: payload is not a JSON object");
  }

  return {
    email: typeof claims.email === "string" ? claims.email : "",
    name:
      (typeof claims.name === "string" && claims.name) ||
      (typeof claims.given_name === "string" || typeof claims.family_name === "string"
        ? `${typeof claims.given_name === "string" ? claims.given_name : ""} ${typeof claims.family_name === "string" ? claims.family_name : ""}`.trim()
        : ""),
    sub: typeof claims.sub === "string" ? claims.sub : "",
    picture: typeof claims.picture === "string" ? claims.picture : undefined,
  };
}

/**
 * Read stored tokens from localStorage.
 * Returns null and clears storage if data is malformed (Requirement 4.6).
 */
export function getStoredTokens(): CognitoTokens | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    const parsed = JSON.parse(stored) as Record<string, unknown>;

    // Validate required fields are present and of expected type
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof parsed.accessToken !== "string" ||
      typeof parsed.idToken !== "string" ||
      typeof parsed.refreshToken !== "string" ||
      typeof parsed.expiresAt !== "number"
    ) {
      // Malformed data — clear and return null (Requirement 4.6)
      clearTokens();
      return null;
    }

    return parsed as unknown as CognitoTokens;
  } catch {
    // Cannot parse — clear and return null (Requirement 4.6)
    clearTokens();
    return null;
  }
}

/**
 * Persist tokens to localStorage.
 */
export function persistTokens(tokens: CognitoTokens): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

/**
 * Remove tokens from localStorage.
 */
export function clearTokens(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Build a fake, unsigned token set for the mock user. Only used when
 * VITE_USE_MOCK=true; it is never sent to any server.
 */
export function createMockTokens(): CognitoTokens {
  const b64url = (obj: object) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const idToken = `${b64url({ alg: "none" })}.${b64url({
    sub: "mock-user-001",
    email: "mock.user@example.com",
    name: "Mock User",
  })}.mock`;
  return {
    accessToken: "mock-access-token",
    idToken,
    refreshToken: "mock-refresh-token",
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  };
}
