import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api";

afterEach(() => vi.restoreAllMocks());

describe("apiRequest", () => {
  it("adds bearer token and serializes JSON", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } }));
    await apiRequest("/api/example", { method: "POST", token: "token", body: { value: 1 } });
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer token");
    expect(init?.body).toBe(JSON.stringify({ value: 1 }));
  });

  it("preserves FormData for attachment uploads", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }));
    const form = new FormData();
    form.set("file", new Blob(["demo"]), "demo.txt");
    await apiRequest("/api/upload", { method: "PUT", body: form });
    expect(fetchMock.mock.calls[0][1]?.body).toBe(form);
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has("content-type")).toBe(false);
  });

  it("maps unauthorized responses to an ApiError", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 401 }));
    await expect(apiRequest("/api/private")).rejects.toEqual(expect.objectContaining({ status: 401 }));
  });
});
