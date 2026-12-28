import Storage from 'expo-sqlite/kv-store';

const SPRINT_REMIND_KEY = 'sprint_9pm_reminder_v1';

let memoryState: boolean | null = null;

export function loadSprintReminderEnabled(): boolean {
  if (memoryState !== null) return memoryState;
  try {
    const raw = Storage.getItemSync(SPRINT_REMIND_KEY);
    memoryState = raw === '1';
  } catch {
    memoryState = false;
  }
  return memoryState;
}

export function saveSprintReminderEnabled(enabled: boolean): void {
  memoryState = enabled;
  try {
    Storage.setItemSync(SPRINT_REMIND_KEY, enabled ? '1' : '0');
  } catch {
    // Graceful no-op on restricted storage
  }
}
