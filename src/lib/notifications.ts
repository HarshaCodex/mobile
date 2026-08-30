import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'grocery-reminders';

/**
 * Hours after a list starts at which we ask whether shopping is done.
 * Deliberately sparse — this is an "occasional nudge", and a list app that
 * buzzes hourly gets its notifications turned off within a day.
 */
const REMINDER_OFFSETS_HOURS = [4, 24, 48];

/** Notifications are scheduled locally, so a list can be nudged while offline. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationSetup(): Promise<boolean> {
  // Simulators cannot show notifications; asking there just noises up the log.
  if (!Device.isDevice) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Shopping reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#16A34A',
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;
  // Asking again after an explicit denial is a no-op on iOS, so don't bother.
  if (!existing.canAskAgain) return false;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/** Fired immediately when a list is created, per the app's core requirement. */
export async function notifyListCreated(listId: string, title: string, itemCount: number) {
  const detail = itemCount > 0 ? `${itemCount} item${itemCount === 1 ? '' : 's'} ready` : 'Add items to get started';
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `“${title}” created`,
      body: detail,
      data: { listId, kind: 'created' },
      ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
    },
    trigger: null, // deliver now
  });
}

/**
 * Queues the follow-up nudges for a list. Replaces any existing reminders for
 * the same list so re-entering PENDING does not stack duplicates.
 */
export async function scheduleReminders(listId: string, title: string) {
  await cancelReminders(listId);

  for (const hours of REMINDER_OFFSETS_HOURS) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Still shopping?',
        body: `Tap to finish “${title}” or mark it done.`,
        data: { listId, kind: 'reminder' },
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: hours * 3600,
        repeats: false,
      },
    });
  }
}

/**
 * Cancels this list's pending reminders. We look them up by the `listId` we
 * stamped into `data` rather than persisting identifiers ourselves — the OS is
 * already the source of truth for what is scheduled.
 */
export async function cancelReminders(listId: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => (n.content.data as { listId?: string } | null)?.listId === listId)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}
