import * as Haptics from 'expo-haptics';

/** Whisper-light tick for switches, filters, tabs, and option presses. */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(() => {});
}

/** Ultra-light crisp tap for compact controls and navigation. */
export function hapticLight(): void {
  Haptics.selectionAsync().catch(() => {});
}

/** Subtle tap for primary CTAs without heavy motor rattle. */
export function hapticMedium(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Gentle, light dopamine pulse on right answers (no heavy double buzz). */
export function hapticSuccess(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Soft, brief feedback for wrong answers or flagged actions. */
export function hapticWarning(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
}

/** Soft subtle feedback for incorrect game moves. */
export function hapticError(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
}
