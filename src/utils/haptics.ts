import * as Haptics from 'expo-haptics';

/** Subtle selection tick for switches, filters, tabs, and ELO ticks. */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(() => {});
}

/** Crisp light tap for compact utility buttons and navigation back. */
export function hapticLight(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Solid medium thump for primary CTA buttons and answer tile selection. */
export function hapticMedium(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

/** Celebratory success pulse when answering right or landing ELO rewards. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {}
  );
}

/** Gentle warning vibration for wrong answers or flagged actions. */
export function hapticWarning(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
    () => {}
  );
}

/** Crisp error feedback for incorrect game card moves or answers. */
export function hapticError(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
    () => {}
  );
}
