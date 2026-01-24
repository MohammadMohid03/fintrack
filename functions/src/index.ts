import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();

type ExternalNotificationPayload = {
  uid: string;
  title: string;
  body: string;
  data?: Record<string, any>;
};

// Sends a push notification via Expo Push API to the user's stored expoPushToken
export const sendExternalNotification = functions.https.onRequest(async (req, res) => {
  try {
    // Basic CORS headers; adjust origins as needed
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, x-api-key');

    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    // Require API key for security
    const apiKey = (functions.config() as any)?.fintrack?.api_key as string | undefined;
    const providedKey = req.header('x-api-key') || '';
    if (apiKey && providedKey !== apiKey) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { uid, title, body, data } = req.body as ExternalNotificationPayload;
    if (!uid || !title || !body) {
      res.status(400).json({ error: 'Missing uid, title, or body' });
      return;
    }

    const db = admin.firestore();
    const userDoc = await db.collection('users').doc(uid).get();
    const expoPushToken = userDoc.get('expoPushToken');
    if (!expoPushToken) {
      res.status(404).json({ error: 'No expoPushToken found for user' });
      return;
    }

    const message = {
      to: expoPushToken,
      title,
      body,
      data,
      sound: 'default',
      priority: 'high',
    } as const;

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });
    const json = await response.json();
    res.status(200).json(json);
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: 'Failed to send notification', details: e?.message });
  }
});
