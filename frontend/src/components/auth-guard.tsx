"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/contexts/auth-context";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { idToken, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !idToken) router.replace("/login");
  }, [idToken, loading, router]);

  if (loading || !idToken) {
    return (
      <main className="centered-page">
        <div className="loader" aria-label="Cargando" />
        <p className="muted">Preparando tu espacio clínico…</p>
      </main>
    );
  }

  return children;
}
