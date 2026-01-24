# Cloudflare Worker: Expo Push Relay (Free)

Deploy this Cloudflare Worker to relay push notifications to Expo Push API, avoiding Firebase billing.

## Deploy

1. Install Wrangler CLI:
   - Windows (PowerShell): `npm i -g wrangler`
2. Authenticate and create project:
   - `wrangler login`
3. Set secret for API key (optional but recommended):
   - `wrangler secret put API_KEY`
4. Deploy:
   - `wrangler deploy`

## Endpoint

- POST https://<your-worker-subdomain>.workers.dev
- Headers:
  - `Content-Type: application/json`
  - `x-api-key: <your-secret>` (if set)
- Body:
```
{
  "to": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
  "title": "Hello",
  "body": "From Cloudflare Worker",
  "data": { "type": "price_alert" }
}
```

Response mirrors Expo Push API response.

## App Flow

- Your app still calls `registerForPushNotificationsAsync` and stores the Expo token (already implemented).
- Your external system calls the Worker with that token.
- Worker forwards to Expo Push API.

## Notes

- Cloudflare Workers Free plan is sufficient for development and low volume.
- For multi-device users, send multiple requests or extend the worker to accept an array `to: string[]` and loop.