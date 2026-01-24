# FinTrack Cloud Functions

This adds an HTTPS endpoint to send push notifications to your app from external services.

## Setup

1. Install Firebase CLI and initialize if not already done:
   - `npm install -g firebase-tools`
   - `firebase login`
   - `firebase use <your-project-id>`

2. Install function deps:
   - `cd functions`
   - `npm install`

3. Deploy:
   - `npm run deploy`

## Endpoint

POST https://us-central1-<your-project-id>.cloudfunctions.net/sendExternalNotification

Body:
```
{
  "uid": "<firebase-auth-uid>",
  "title": "Hello",
  "body": "From external service",
  "data": { "type": "price_alert", "symbol": "AAPL" }
}
```

The function looks up `users/{uid}/expoPushToken` in Firestore, then sends via Expo Push API.
