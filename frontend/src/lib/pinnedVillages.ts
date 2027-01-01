const STORAGE_KEY = 'jr_pinned_villages';
const MAX_PINNED = 8;

export function getPinnedVillages(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  } catch {
    return [];
  }
}

export function isVillagePinned(name: string): boolean {
  const lower = name.toLowerCase();
  return getPinnedVillages().some((v) => v.toLowerCase() === lower);
}

export function togglePinnedVillage(name: string): string[] {
  const current = getPinnedVillages();
  const lower = name.toLowerCase();
  const exists = current.some((v) => v.toLowerCase() === lower);
  const next = exists
    ? current.filter((v) => v.toLowerCase() !== lower)
    : [name, ...current].slice(0, MAX_PINNED);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage access errors.
  }
  return next;
}

export function removePinnedVillage(name: string): string[] {
  const lower = name.toLowerCase();
  const next = getPinnedVillages().filter((v) => v.toLowerCase() !== lower);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage access errors.
  }
  return next;
}

export function clearPinnedVillages(): string[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
  return [];
}
