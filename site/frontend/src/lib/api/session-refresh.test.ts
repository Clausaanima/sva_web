import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";



import {

  refreshSessionOnce,

  resetRefreshSessionStateForTests,

} from "./session-refresh";



const clearAuthTokens = vi.fn(() => Promise.resolve());



vi.mock("./token", () => ({

  clearAuthTokens: (...args: unknown[]) => clearAuthTokens(...args),

}));



describe("refreshSessionOnce", () => {

  beforeEach(() => {

    resetRefreshSessionStateForTests();

    clearAuthTokens.mockClear();

    vi.stubGlobal(

      "fetch",

      vi.fn(() => Promise.resolve(new Response("{}", { status: 200 }))),

    );

  });



  afterEach(() => {

    vi.unstubAllGlobals();

    vi.clearAllMocks();

  });



  it("deduplicates parallel refresh calls", async () => {

    const [a, b, c] = await Promise.all([

      refreshSessionOnce(),

      refreshSessionOnce(),

      refreshSessionOnce(),

    ]);

    expect(a).toBe(true);

    expect(b).toBe(true);

    expect(c).toBe(true);

    expect(fetch).toHaveBeenCalledTimes(1);

    expect(fetch).toHaveBeenCalledWith(

      "/api/auth/refresh",

      expect.objectContaining({ method: "POST", credentials: "include" }),

    );

  });



  it("clears session when refresh fails", async () => {

    vi.stubGlobal(

      "fetch",

      vi.fn(() => Promise.resolve(new Response("{}", { status: 401 }))),

    );

    const ok = await refreshSessionOnce();

    expect(ok).toBe(false);

    expect(clearAuthTokens).toHaveBeenCalledTimes(1);

  });

});

