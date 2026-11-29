// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PASSPORT_STORAGE_KEY } from "@/lib/passport/storage";
import { resetPassport, setPassportVisited, usePassport } from "./usePassport";

beforeEach(async () => {
  localStorage.clear();
  await resetPassport();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("passport store", () => {
  it("synchronizes mounted surfaces and persists an idempotent date across mounts", async () => {
    const first = renderHook(usePassport);
    const second = renderHook(usePassport);
    await act(async () => {
      await setPassportVisited("1", "Cafe", true);
      await setPassportVisited("1", "Renamed", true);
    });
    const visit = first.result.current.data.visits["1"];
    expect(visit.name).toBe("Cafe");
    expect(second.result.current.data.visits["1"]).toEqual(visit);
    expect(JSON.parse(localStorage.getItem(PASSPORT_STORAGE_KEY)!).visits["1"]).toEqual(visit);
    first.unmount();
    second.unmount();
    const remount = renderHook(usePassport);
    expect(remount.result.current.data.visits["1"]).toEqual(visit);
  });

  it("tracks storage changes from another tab, including reset", async () => {
    const hook = renderHook(usePassport);
    await act(async () => { await setPassportVisited("4", "Cafe", true); });
    act(() => {
      localStorage.removeItem(PASSPORT_STORAGE_KEY);
      window.dispatchEvent(new StorageEvent("storage", { key: PASSPORT_STORAGE_KEY, storageArea: localStorage }));
    });
    expect(hook.result.current.data.visits).toEqual({});
  });

  it("preserves a broken backup when a new visit is marked", async () => {
    localStorage.setItem(PASSPORT_STORAGE_KEY, '{"version":5}');
    const hook = renderHook(usePassport);
    await act(async () => { await setPassportVisited("4", "Cafe", true); });
    expect(hook.result.current.status).toBe("invalid");
    expect(hook.result.current.data.visits["4"]).toBeDefined();
    expect(localStorage.getItem(PASSPORT_STORAGE_KEY)).toBe('{"version":5}');
  });

  it("keeps a failed removal in memory and applies it when storage returns", async () => {
    const hook = renderHook(usePassport);
    await act(async () => { await setPassportVisited("4", "Cafe", true); });
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
    await act(async () => { await setPassportVisited("4", "Cafe", false); });
    expect(hook.result.current.status).toBe("temporary");
    expect(hook.result.current.data.visits["4"]).toBeUndefined();
    blocked.mockRestore();
    await act(async () => { await setPassportVisited("5", "Another", true); });
    expect(hook.result.current.status).toBe("ready");
    expect(JSON.parse(localStorage.getItem(PASSPORT_STORAGE_KEY)!).visits["4"]).toBeUndefined();
  });
});
