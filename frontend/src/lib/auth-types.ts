export interface AuthUser {
  email: string;
  name: string;
  sub: string;
  picture?: string;
}

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: () => void;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  handleCallback: (code: string) => Promise<AuthResult>;
  /** Error from the last signIn attempt (e.g., missing Web Crypto or sessionStorage) */
  signInError: AuthError | null;
  /** Clear the signIn error */
  clearSignInError: () => void;
}

export type AuthResult =
  | { success: true }
  | { success: false; error: AuthError };

export interface AuthError {
  code: AuthErrorCode;
  message: string;
}

export type AuthErrorCode =
  | "OAUTH_CODE_EXCHANGE_FAILED"
  | "OAUTH_STATE_MISMATCH"
  | "TOKEN_REFRESH_FAILED"
  | "POPUP_BLOCKED"
  | "CONSENT_DENIED"
  | "NETWORK_ERROR"
  | "BROWSER_INCOMPATIBLE"
  | "STORAGE_UNAVAILABLE"
  | "UNKNOWN";

export type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: AuthUser; tokens: CognitoTokens };

export interface CognitoTokens {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

export const COGNITO_CONFIG = {
  userPoolId: "us-east-1_stpz9SkPi",
  clientId: "61qm2hoetcdc9rkstfnvldaiio",
  region: "us-east-1",
  hostedUiDomain: "us-east-1stpz9skpi.auth.us-east-1.amazoncognito.com",
  redirectUri: `${window.location.origin}/auth/callback`,
  logoutUri: window.location.origin,
  scopes: ["openid", "email", "profile"],
  identityProvider: "Google",
} as const;
