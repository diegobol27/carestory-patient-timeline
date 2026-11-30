import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  client: { auth: { signInWithOAuth: vi.fn(), getUser: vi.fn() } },
  managed: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: mocks.client }));
vi.mock("@/integrations/lovable", () => ({ lovable: { auth: { signInWithOAuth: mocks.managed } } }));
import { signInGoogle } from "./google-auth";

describe("Google backend isolation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.__CARESTORY_SUPABASE_CONFIG__ = { url: "https://nefevafddludrdbuxgks.supabase.co", key: "public-test-key" };
  });
  it("uses managed Google for the Cloud backend and verifies the returned session", async () => {
    mocks.managed.mockResolvedValue({ error: null });
    mocks.client.auth.getUser.mockResolvedValue({ data: { user: { id: "existing-user" } }, error: null });
    expect(await signInGoogle()).toEqual({ id: "existing-user" });
    expect(mocks.managed).toHaveBeenCalledWith("google", { redirect_uri: window.location.origin + "/auth" });
    expect(mocks.client.auth.signInWithOAuth).not.toHaveBeenCalled();
  });
  it("preserves direct Google for the external production backend", async () => {
    window.__CARESTORY_SUPABASE_CONFIG__ = { url: "https://dvohsvrctrdwwbxwjlml.supabase.co", key: "public-test-key" };
    mocks.client.auth.signInWithOAuth.mockResolvedValue({ error: null });
    await signInGoogle();
    expect(mocks.client.auth.signInWithOAuth).toHaveBeenCalledWith({ provider: "google", options: { redirectTo: window.location.origin + "/auth" } });
    expect(mocks.managed).not.toHaveBeenCalled();
  });
  it("waits for the callback instead of reading a session during a full-page redirect", async () => {
    mocks.managed.mockResolvedValue({ error: null, redirected: true });
    await signInGoogle();
    expect(mocks.client.auth.getUser).not.toHaveBeenCalled();
  });
  it("does not accept a missing session", async () => {
    mocks.managed.mockResolvedValue({ error: null });
    mocks.client.auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(signInGoogle()).rejects.toThrow("No fue posible confirmar la sesión de Google");
  });
});