import { sendNotification, setVapidDetails, WebPushError } from 'web-push';
import { z } from 'zod';

// Web push: offers as phone notifications, for customers without email or
// Google Wallet. Free: browsers deliver through their own push services
// (Google FCM, Apple APNs, Mozilla). Leave the keys empty to turn it off.
// Make a key pair with: npx web-push generate-vapid-keys
const publicKey = process.env.VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
export const pushKey = publicKey && privateKey ? publicKey : null;

if (pushKey) {
  // Push services contact this if our messages misbehave: an https URL or mailto:.
  const subject =
    process.env.VAPID_SUBJECT || process.env.APP_URL || 'mailto:dev@example.com';
  setVapidDetails(subject, pushKey, privateKey!);
}

/** What the browser's PushSubscription.toJSON() gives us. */
export const PushSub = z.object({
  endpoint: z.string().url().startsWith('https://').max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});
export type PushSub = z.infer<typeof PushSub>;

/** Sends one notification. 'gone' = the phone dropped this subscription; delete it. */
export async function push(
  sub: PushSub,
  msg: { title: string; body: string; url: string; icon?: string },
): Promise<'ok' | 'gone'> {
  try {
    await sendNotification(sub, JSON.stringify(msg), { TTL: 7 * 86_400 });
    return 'ok';
  } catch (e) {
    if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
      return 'gone';
    }
    throw e;
  }
}
