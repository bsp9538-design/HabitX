import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { span, list, nowDay, rest } from "./core";
export const native = Capacitor.isNativePlatform();
export const buzz = () =>
  native
    ? Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})
    : navigator.vibrate?.(16);
export async function allowAlerts() {
  if (native)
    return (
      (await LocalNotifications.requestPermissions()).display === "granted"
    );
  return (await Notification.requestPermission()) === "granted";
}
let queued,
  chain = Promise.resolve();
export function reschedule(s) {
  if (!native) return;
  clearTimeout(queued);
  queued = setTimeout(() => {
    chain = chain
      .then(async () => {
        const pending = await LocalNotifications.getPending();
        if (pending.notifications.length)
          await LocalNotifications.cancel(pending);
        const alerts = [];
        if (s.timer?.end > Date.now())
          alerts.push({
            title: "Timer finished",
            body: s.timer.title,
            schedule: { at: new Date(s.timer.end) },
          });
        if (s.prefs.notify)
          for (const d of span(nowDay(), 14)) {
            if (rest(s, d)) continue;
            const tasks = list(s, d).filter((t) => !t.done && !t.skip);
            for (const t of tasks) {
              if (!t.at || t.remind == null || t.remind === "") continue;
              const at = new Date(
                +new Date(d + "T" + t.at) - Number(t.remind) * 60000,
              );
              if (+at > Date.now())
                alerts.push({
                  title: t.title,
                  body: "Starts at " + t.at,
                  schedule: { at },
                });
            }
            const at = new Date(d + "T20:00");
            if (tasks.length && s.prefs.evening && +at > Date.now())
              alerts.push({
                title: "HabitX",
                body: "Check in on your day",
                schedule: { at },
              });
          }
        const notifications = alerts
          .sort((a, b) => a.schedule.at - b.schedule.at)
          .slice(0, 60)
          .map((a, i) => ({ ...a, id: i + 1 }));
        if (notifications.length)
          await LocalNotifications.schedule({ notifications });
      })
      .catch(console.warn);
  }, 400);
}
