"use client";

import { useSyncExternalStore } from "react";
import { emptyPassport, isCafeId, mergePassports, parsePassport, PASSPORT_STORAGE_KEY, type PassportData } from "@/lib/passport/storage";

type Status = "loading" | "ready" | "temporary" | "invalid";
type Snapshot = { data: PassportData; status: Status };
const serverSnapshot: Snapshot = { data: emptyPassport, status: "loading" };
let snapshot = serverSnapshot;
let invalidBackup: string | null = null;
type Update = (current: PassportData) => PassportData;
let pendingUpdates: Update[] = [];
const listeners = new Set<() => void>();

function publish(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function read(): Snapshot {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
  } catch {
    return { data: snapshot.data, status: "temporary" };
  }
  if (raw === null) {
    invalidBackup = null;
    return { data: emptyPassport, status: "ready" };
  }
  try {
    const data = parsePassport(raw);
    invalidBackup = null;
    return { data, status: "ready" };
  } catch {
    invalidBackup = raw;
    return { data: snapshot.status === "invalid" ? snapshot.data : emptyPassport, status: "invalid" };
  }
}

function onStorage(event: StorageEvent) {
  try {
    if (event.storageArea && event.storageArea !== window.localStorage) return;
  } catch {
    return;
  }
  if (event.key !== PASSPORT_STORAGE_KEY && event.key !== null) return;
  const disk = read();
  if (disk.status !== "ready") {
    publish(disk);
    return;
  }
  if (event.newValue === null) pendingUpdates = [];
  const data = pendingUpdates.reduce((current, update) => update(current), disk.data);
  publish({ data, status: pendingUpdates.length ? "temporary" : "ready" });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("storage", onStorage);
    if (snapshot.status !== "temporary" && snapshot.status !== "invalid") publish(read());
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function change(update: Update, operation?: "restore" | "reset") {
  const commit = () => {
    const disk = read();
    const current = disk.status === "ready"
      ? pendingUpdates.reduce((data, apply) => apply(data), disk.data)
      : disk.data;
    const data = update(current);
    if (disk.status === "invalid" && !operation) {
      publish({ data, status: "invalid" });
      return false;
    }

    const serialized = JSON.stringify(data);
    try {
      parsePassport(serialized);
    } catch {
      return false;
    }
    try {
      if (operation === "reset") window.localStorage.removeItem(PASSPORT_STORAGE_KEY);
      else window.localStorage.setItem(PASSPORT_STORAGE_KEY, serialized);
      pendingUpdates = [];
      invalidBackup = null;
      publish({ data, status: "ready" });
      return true;
    } catch {
      if (operation === "reset") pendingUpdates = [update];
      else pendingUpdates.push(update);
      publish({ data, status: disk.status === "invalid" ? "invalid" : "temporary" });
      return false;
    }
  };

  const locks = navigator.locks;
  if (locks?.request) return locks.request(PASSPORT_STORAGE_KEY, commit).catch(commit);
  return Promise.resolve(commit());
}

export function setPassportVisited(id: string, name: string, visited: boolean) {
  if (!isCafeId(id)) return Promise.resolve(false);
  const markedAt = new Date().toISOString();
  return change((current) => {
    if (Boolean(current.visits[id]) === visited) return current;
    const visits = { ...current.visits };
    if (visited) visits[id] = { cafeId: id, name: name.slice(0, 160), markedAt };
    else delete visits[id];
    return { ...current, visits };
  });
}

export function restorePassport(backup: PassportData) {
  return change((current) => mergePassports(current, backup), "restore");
}

export function resetPassport() {
  return change(() => emptyPassport, "reset");
}

export function getInvalidPassportBackup() {
  return invalidBackup;
}

export function usePassport() {
  return useSyncExternalStore(subscribe, () => snapshot, () => serverSnapshot);
}
