"use client";

import { CognitoAuth, type AuthSession } from "amazon-cognito-identity-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { config } from "@/lib/config";
import { isUserRole } from "@/lib/access";
import type { AuthUser } from "@/lib/types";

interface AuthContextValue {
  user: AuthUser | null;
  idToken: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const cognitoAuth = new CognitoAuth({
  userPoolId: config.cognitoUserPoolId,
  clientId: config.cognitoClientId,
});

function mapSession(session: AuthSession) {
  const idToken = session.tokens?.idToken;
  if (!idToken) throw new Error("No fue posible iniciar la sesión. Intenta nuevamente.");
  const payload = idToken.payload as Record<string, unknown>;
  const rawGroups = Array.isArray(payload["cognito:groups"]) ? payload["cognito:groups"] : [];
  const groups = rawGroups.filter(isUserRole);

  return {
    token: idToken.toString(),
    user: {
      subject: String(payload.sub ?? ""),
      email: String(payload.email ?? payload["cognito:username"] ?? ""),
      username: String(payload["cognito:username"] ?? payload.email ?? ""),
      groups,
      center: typeof payload["custom:center"] === "string" ? payload["custom:center"] : undefined,
      specialty:
        typeof payload["custom:specialty"] === "string" ? payload["custom:specialty"] : undefined,
    } satisfies AuthUser,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const session = await cognitoAuth.fetchAuthSession();
        if (!cancelled && session.tokens?.idToken) {
          const restored = mapSession(session);
          setUser(restored.user);
          setIdToken(restored.token);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void restoreSession();
    return () => { cancelled = true; };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const result = await cognitoAuth.signIn({ username: email.trim(), password });
      if (!result.isSignedIn) {
        const step = result.nextStep.signInStep;
        const detail = step === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED"
          ? "Debes actualizar tu contraseña antes de ingresar. Comunícate con soporte."
          : "Tu cuenta requiere una verificación adicional. Comunícate con soporte.";
        throw new Error(detail);
      }
      const session = await cognitoAuth.fetchAuthSession();
      const authenticated = mapSession(session);
      setUser(authenticated.user);
      setIdToken(authenticated.token);
    } catch (cause) {
      const name = cause instanceof Error ? cause.name : "";
      if (name === "NotAuthorizedException" || name === "UserNotFoundException") {
        throw new Error("Correo o contraseña incorrectos.");
      }
      if (name === "TooManyRequestsException") {
        throw new Error("Realizaste demasiados intentos. Espera un momento y vuelve a intentarlo.");
      }
      if (name === "UserNotConfirmedException") {
        throw new Error("Tu cuenta aún no está habilitada. Comunícate con soporte.");
      }
      throw cause instanceof Error ? cause : new Error("No fue posible iniciar sesión.");
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await cognitoAuth.signOut();
    setUser(null);
    setIdToken(null);
  }, []);

  const getIdToken = useCallback(async () => {
    const session = await cognitoAuth.fetchAuthSession();
    const authenticated = mapSession(session);
    setUser(authenticated.user);
    setIdToken(authenticated.token);
    return authenticated.token;
  }, []);

  const value = useMemo(
    () => ({ user, idToken, loading, signIn, signOut, getIdToken }),
    [user, idToken, loading, signIn, signOut, getIdToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe utilizarse dentro de AuthProvider");
  return context;
}
