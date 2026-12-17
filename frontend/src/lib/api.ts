export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiOptions extends Omit<RequestInit, "body"> {
  token?: string | null;
  body?: unknown;
  accessReason?: string;
  timeoutMs?: number;
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const response = await request(path, options);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function apiRequestBlob(path: string, options: ApiOptions = {}): Promise<Blob> {
  const response = await request(path, options);
  return response.blob();
}

async function request(path: string, options: ApiOptions): Promise<Response> {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Ruta de API inválida.");
  const { token, body, accessReason, headers, timeoutMs = 30_000, signal, ...requestInit } = options;
  const requestHeaders = new Headers(headers);

  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  if (accessReason) requestHeaders.set("X-Access-Reason", accessReason);
  const isNativeBody = body instanceof FormData || body instanceof Blob || body instanceof ArrayBuffer || typeof body === "string";
  if (body !== undefined && !isNativeBody) requestHeaders.set("Content-Type", "application/json");

  const response = await fetch(`/backend${path}`, {
    ...requestInit,
    headers: requestHeaders,
    body: body === undefined ? undefined : isNativeBody ? body as BodyInit : JSON.stringify(body),
    cache: "no-store",
    credentials: "omit",
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const messages: Record<number, string> = {
      400: "Revisa la información ingresada e intenta nuevamente.",
      401: "Tu sesión venció. Ingresa nuevamente para continuar.",
      403: "No tienes permisos para realizar esta acción.",
      404: "No encontramos la información solicitada.",
      409: "La información cambió mientras trabajabas. Actualiza e intenta nuevamente.",
      503: "El servicio está temporalmente fuera de línea. Intenta nuevamente en unos minutos.",
    };
    throw new ApiError(messages[response.status] ?? "No pudimos completar la solicitud. Intenta nuevamente.", response.status);
  }
  return response;
}
