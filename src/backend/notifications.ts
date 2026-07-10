import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Requests permissions to send local notifications on iOS/Android.
 * Returns true if permissions are granted.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

/**
 * Schedules a local reminder notification for a specific task.
 * Fires at 9:00 AM on the task's due date.
 * If the due date is in the past, no notification is scheduled.
 */
export async function scheduleTaskNotification(
  taskId: number,
  title: string,
  dueDateStr: string | null
): Promise<void> {
  if (Platform.OS === 'web' || !dueDateStr) return;

  // Cancel any existing notification for this task first to avoid duplicates
  await cancelTaskNotification(taskId);

  // Set notification to fire at 09:00 AM on the due date
  const triggerDate = new Date(`${dueDateStr}T09:00:00`);
  const now = new Date();

  // Determine trigger date/time
  const todayStr = now.toISOString().slice(0, 10);
  let finalTrigger: Date = triggerDate;

  if (dueDateStr === todayStr) {
    // If the due date is today, fire it 5 seconds in the future for instant testing/feedback!
    const testTrigger = new Date();
    testTrigger.setSeconds(testTrigger.getSeconds() + 5);
    finalTrigger = testTrigger;
  } else if (triggerDate.getTime() <= now.getTime()) {
    // If it's a past date, don't schedule a notification
    return;
  }

  const identifier = `task-${taskId}`;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: 'Task Reminder 🔔',
        body: title,
        sound: true,
        data: { taskId },
      },
      trigger: finalTrigger,
    });
  } catch (error) {
    console.warn(`[Notifications] Failed to schedule for task ${taskId}:`, error);
  }
}

/**
 * Cancels a scheduled local notification for a specific task.
 */
export async function cancelTaskNotification(taskId: number): Promise<void> {
  if (Platform.OS === 'web') return;

  const identifier = `task-${taskId}`;
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch (error) {
    // If not found or error, ignore
  }
}
