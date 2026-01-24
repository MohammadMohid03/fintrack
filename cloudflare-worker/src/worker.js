export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405, headers: corsHeaders() });
    }

    const providedKey = request.headers.get('x-api-key') || '';
    if (env.API_KEY && providedKey !== env.API_KEY) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: jsonHeaders() });
    }

    try {
      const body = await request.json();
      const { to, title, body: msgBody, data } = body || {};
      if (!to || !title || !msgBody) {
        return new Response(JSON.stringify({ error: 'Missing to/title/body' }), { status: 400, headers: jsonHeaders() });
      }

      const payload = { to, title, body: msgBody, data, sound: 'default', priority: 'high' };
      const resp = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await resp.json();
      return new Response(JSON.stringify(json), { status: 200, headers: jsonHeaders() });
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Failed', details: String(e) }), { status: 500, headers: jsonHeaders() });
    }
  }
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-api-key'
  };
}

function jsonHeaders() {
  return { 'Content-Type': 'application/json', ...corsHeaders() };
}
