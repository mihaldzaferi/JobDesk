// Pulls the most recent Gmail messages for the caller's connected Google
// account, caches new ones (unanalyzed), then hands them to analyze-emails.
// Called by the app (pull-to-refresh, post-connect) with the user's JWT.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID')!;
const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET')!;
const MAX_MESSAGES = 25;

async function refreshAccessToken(refreshToken: string) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) return null;
  return res.json() as Promise<{ access_token: string; expires_in: number }>;
}

function headerValue(headers: { name: string; value: string }[], name: string) {
  return headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value ?? null;
}

function parseSenderHeader(from: string | null): { name: string | null; email: string | null } {
  if (!from) return { name: null, email: null };
  const match = from.match(/^(.*?)\s*<(.+)>$/);
  if (match) return { name: match[1].replace(/"/g, '').trim() || null, email: match[2].trim() };
  return { name: null, email: from.trim() };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

  const admin = createClient(supabaseUrl, serviceRoleKey);

  const { data: account } = await admin
    .from('connected_accounts')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', 'google')
    .single();
  if (!account) return new Response('No connected Google account', { status: 400, headers: corsHeaders });

  const { data: tokenRow } = await admin
    .from('email_account_tokens')
    .select('*')
    .eq('connected_account_id', account.id)
    .single();
  if (!tokenRow) return new Response('No stored tokens for this account', { status: 400, headers: corsHeaders });

  let accessToken = tokenRow.access_token;
  if (new Date(tokenRow.expires_at).getTime() < Date.now() + 60_000) {
    const refreshed = await refreshAccessToken(tokenRow.refresh_token);
    if (!refreshed) {
      await admin.from('connected_accounts').update({ needs_reconnect: true }).eq('id', account.id);
      return new Response('Google token refresh failed — reconnect required', { status: 401, headers: corsHeaders });
    }
    accessToken = refreshed.access_token;
    await admin
      .from('email_account_tokens')
      .update({ access_token: accessToken, expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString() })
      .eq('connected_account_id', account.id);
  }

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${MAX_MESSAGES}&labelIds=INBOX`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!listRes.ok) return new Response('Gmail list request failed', { status: 502, headers: corsHeaders });
  const { messages } = (await listRes.json()) as { messages?: { id: string }[] };

  let newCount = 0;
  for (const { id } of messages ?? []) {
    const { data: existing } = await admin
      .from('emails_cache')
      .select('id')
      .eq('connected_account_id', account.id)
      .eq('provider_message_id', id)
      .maybeSingle();
    if (existing) continue;

    const msgRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!msgRes.ok) continue;
    const msg = await msgRes.json();
    const headers = msg.payload?.headers ?? [];
    const { name: senderName, email: senderEmail } = parseSenderHeader(headerValue(headers, 'From'));

    const { error: insertError } = await admin.from('emails_cache').insert({
      user_id: user.id,
      connected_account_id: account.id,
      provider_message_id: id,
      subject: headerValue(headers, 'Subject'),
      sender_name: senderName,
      sender_email: senderEmail,
      snippet: msg.snippet ?? null,
      received_at: new Date(Number(msg.internalDate)).toISOString(),
    });
    if (!insertError) newCount++;
  }

  await admin.from('connected_accounts').update({ last_synced_at: new Date().toISOString() }).eq('id', account.id);

  if (newCount > 0) {
    await fetch(`${supabaseUrl}/functions/v1/analyze-emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.id }),
    });
  }

  return new Response(JSON.stringify({ synced: newCount }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
});
