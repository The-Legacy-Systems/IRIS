export async function sendBrowserPushNotification(title: string, body: string) {
  if (!('Notification' in window)) return;
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return;
  new Notification(title, { body });
}
