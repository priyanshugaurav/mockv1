import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';

const HAPTICS_KEY = 'prefs_haptics_v1';
let hapticsCache: boolean | null = null;

export function isHapticsEnabled(): boolean {
  if (hapticsCache !== null) return hapticsCache;
  try {
    const raw = Storage.getItemSync(HAPTICS_KEY);
    hapticsCache = raw === null ? true : raw === '1';
  } catch {
    hapticsCache = true;
  }
  return hapticsCache;
}

export function setHapticsEnabled(enabled: boolean): void {
  hapticsCache = enabled;
  try {
    Storage.setItemSync(HAPTICS_KEY, enabled ? '1' : '0');
  } catch {
    // Keep memory flag active if storage fails
  }
}

/** Whisper-light tick for switches, filters, tabs, and option presses. */
export function hapticSelection(): void {
  if (!isHapticsEnabled()) return;
  Haptics.selectionAsync().catch(() => {});
}

/** Ultra-light crisp tap for compact controls and navigation. */
export function hapticLight(): void {
  if (!isHapticsEnabled()) return;
  Haptics.selectionAsync().catch(() => {});
}

/** Subtle tap for primary CTAs without heavy motor rattle. */
export function hapticMedium(): void {
  if (!isHapticsEnabled()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Gentle, light dopamine pulse on right answers (no heavy double buzz). */
export function hapticSuccess(): void {
  if (!isHapticsEnabled()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Soft, brief feedback for wrong answers or flagged actions. */
export function hapticWarning(): void {
  if (!isHapticsEnabled()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
}

/** Soft subtle feedback for incorrect game moves. */
export function hapticError(): void {
  if (!isHapticsEnabled()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
}
