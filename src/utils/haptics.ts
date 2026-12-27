import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Subtle selection tick for switches, filters, tabs, and ELO ticks. */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(() => {});
}

/** Crisp light tap for compact utility buttons and navigation back. */
export function hapticLight(): void {
  if (Platform.OS === 'android') {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Keyboard_Tap).catch(
      () => Haptics.selectionAsync().catch(() => {})
    );
    return;
  }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Solid medium thump for primary CTA buttons and answer tile selection. */
export function hapticMedium(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

/** Delicate celebratory tick synced with FEED dopamine peak (never heavy). */
export function hapticDopamineWin(): void {
  if (Platform.OS === 'android') {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(
      () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {})
    );
    return;
  }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
}

/** Ultra-light tick for incorrect FEED answer / miss without jarring buzz. */
export function hapticDopamineMiss(): void {
  if (Platform.OS === 'android') {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick).catch(
      () => Haptics.selectionAsync().catch(() => {})
    );
    return;
  }
  Haptics.selectionAsync().catch(() => {});
}

/** Celebratory success pulse when answering right in Arena or matching drills. */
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
