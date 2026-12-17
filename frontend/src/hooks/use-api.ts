"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/contexts/auth-context";
import { ApiError, apiRequest, apiRequestBlob } from "@/lib/api";

export function useApi() {
  const { getIdToken, signOut } = useAuth();
  const router = useRouter();

  const handleUnauthorized = useCallback(async (cause: unknown) => {
    if (cause instanceof ApiError && cause.status === 401) {
      await signOut();
      router.replace("/login");
    }
    throw cause;
  }, [router, signOut]);

  const request = useCallback(async <T,>(path: string, options: Parameters<typeof apiRequest<T>>[1] = {}) => {
    try {
      return await apiRequest<T>(path, { ...options, token: await getIdToken() });
    } catch (cause) {
      return handleUnauthorized(cause) as never;
    }
  }, [getIdToken, handleUnauthorized]);

  const requestBlob = useCallback(async (path: string, options: Parameters<typeof apiRequestBlob>[1] = {}) => {
    try {
      return await apiRequestBlob(path, { ...options, token: await getIdToken() });
    } catch (cause) {
      return handleUnauthorized(cause) as never;
    }
  }, [getIdToken, handleUnauthorized]);

  return { request, requestBlob };
}
