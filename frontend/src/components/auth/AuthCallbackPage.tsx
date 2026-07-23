import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { clearTokens } from "@/services/auth";

type CallbackStatus =
  | { state: "loading" }
  | { state: "consent_denied" }
  | { state: "error"; message: string; errorType: "network" | "server" | "generic" };

export function AuthCallbackPage() {
  const { handleCallback, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Compute initial status from URL params to avoid setState in effect
  const initialStatus = useMemo((): CallbackStatus => {
    const error = searchParams.get("error");
    if (error) {
      // Consent denied at Google (Requirement 13.1)
      // Ensure no stale tokens remain (Requirement 13.4)
      clearTokens();
      return { state: "consent_denied" };
    }

    const code = searchParams.get("code");
    if (!code) {
      // Invalid callback — no code or error present (Requirement 3.10)
      clearTokens();
      return {
        state: "error",
        message:
          "Invalid authentication callback. No authorization code was provided.",
        errorType: "generic",
      };
    }

    return { state: "loading" };
  }, [searchParams]);

  const [status, setStatus] = useState<CallbackStatus>(initialStatus);

  useEffect(() => {
    const code = searchParams.get("code");

    // Only proceed if we have a code to exchange
    if (!code || initialStatus.state !== "loading") {
      return;
    }

    // Exchange authorization code for tokens (Requirement 3.1, 3.2)
    async function exchangeCode() {
      const result = await handleCallback(code!);
      if (result.success) {
        // Navigate to stored return path and clean up (Requirement 3.5)
        const returnPath =
          sessionStorage.getItem("banjir-return-path") || "/";
        sessionStorage.removeItem("banjir-return-path");
        navigate(returnPath, { replace: true });
      } else if (result.success === false) {
        // Ensure no stale tokens (Requirement 13.4)
        clearTokens();

        // Differentiate network vs server errors (Requirements 13.2, 13.3)
        const errorType =
          result.error.code === "NETWORK_ERROR" ? "network" : "server";
        setStatus({
          state: "error",
          message: result.error.message || "Sign-in failed. Please try again.",
          errorType,
        });
      }
    }

    void exchangeCode();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Loading state — token exchange in progress (Requirement 3.9)
  if (status.state === "loading") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-lg text-muted-foreground">Signing you in...</p>
        </div>
      </main>
    );
  }

  // Consent denied state (Requirement 13.1)
  if (status.state === "consent_denied") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="flex flex-col items-center gap-4 max-w-md">
          <span className="text-4xl" aria-hidden="true">🔒</span>
          <h1 className="text-xl font-semibold tracking-tight">
            Authentication Denied
          </h1>
          <p className="text-muted-foreground">
            Authentication was denied. The app remains fully usable without signing in —
            all flood data, maps, and alerts are accessible.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <Link
              to="/"
              className={buttonVariants({ variant: "default" })}
            >
              Continue to app
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Error state — network or server errors (Requirements 13.2, 13.3)
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="flex flex-col items-center gap-4 max-w-md">
        <span className="text-4xl" aria-hidden="true">⚠️</span>
        <h1 className="text-xl font-semibold tracking-tight">
          {status.errorType === "network" ? "Connection Error" : "Sign-in Issue"}
        </h1>
        <p className="text-muted-foreground">{status.message}</p>
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          {/* Retry button restarts the sign-in flow (Requirements 13.2, 13.3) */}
          <button
            type="button"
            onClick={signIn}
            className={buttonVariants({ variant: "default" })}
          >
            Restart sign-in
          </button>
          <Link
            to="/"
            className={buttonVariants({ variant: "outline" })}
          >
            Return home
          </Link>
        </div>
      </div>
    </main>
  );
}
