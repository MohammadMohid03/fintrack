export type RelayPayload = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, any>;
};

export async function sendViaPushRelay(payload: RelayPayload) {
  const url = process.env.EXPO_PUBLIC_PUSH_RELAY_URL;
  const apiKey = process.env.EXPO_PUBLIC_PUSH_RELAY_API_KEY;
  if (!url) {
    throw new Error('Missing EXPO_PUBLIC_PUSH_RELAY_URL');
  }
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { 'x-api-key': apiKey } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Relay failed: ${resp.status} ${text}`);
  }
  return resp.json();
}
