import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  finishNativeGoogleLogin,
  NATIVE_AUTH_REDIRECT,
  setNativeGoogleBrowser,
  startGoogleLogin,
} from "./native-google-auth";

const auth = vi.hoisted(() => ({ signInWithOAuth: vi.fn(), exchangeCodeForSession: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
const browser = vi.fn();
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  setNativeGoogleBrowser(browser);
  auth.signInWithOAuth.mockResolvedValue({
    data: { url: "https://example.invalid/oauth" },
    error: null,
  });
  auth.exchangeCodeForSession.mockResolvedValue({ data: { session: {} }, error: null });
});
describe("login do Android", () => {
  it("abre o navegador do aparelho e consome uma única vez o retorno duplicado", async () => {
    await startGoogleLogin();
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: NATIVE_AUTH_REDIRECT, skipBrowserRedirect: true },
    });
    expect(browser).toHaveBeenCalledWith("https://example.invalid/oauth");
    const url = NATIVE_AUTH_REDIRECT + "?code=test-flow";
    expect(await Promise.all([finishNativeGoogleLogin(url), finishNativeGoogleLogin(url)])).toEqual(
      [true, false],
    );
    expect(auth.exchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("ccw-native-oauth-start")).toBeNull();
  });
  it("limpa um acesso cancelado e permite iniciar outro", async () => {
    await startGoogleLogin();
    await expect(
      finishNativeGoogleLogin(NATIVE_AUTH_REDIRECT + "?error=access_denied"),
    ).rejects.toThrow();
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
    await startGoogleLogin();
    expect(await finishNativeGoogleLogin(NATIVE_AUTH_REDIRECT + "?code=retry")).toBe(true);
  });
});
