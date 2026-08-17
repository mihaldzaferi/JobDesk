// Called by the app immediately after a Google OAuth sign-in completes.
// Persists the Google access/refresh token pair server-side so sync-inbox can
// call the Gmail API in the background, independent of the client session.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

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

  const { access_token, refresh_token } = await req.json();
  if (!access_token || !refresh_token) {
    return new Response('Missing access_token/refresh_token', { status: 400, headers: corsHeaders });
  }

  const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!userinfoRes.ok) return new Response('Could not verify Google token', { status: 400, headers: corsHeaders });
  const userinfo = await userinfoRes.json();

  const admin = createClient(supabaseUrl, serviceRoleKey);

  const { data: account, error: upsertError } = await admin
    .from('connected_accounts')
    .upsert(
      { user_id: user.id, provider: 'google', provider_account_email: userinfo.email, needs_reconnect: false },
      { onConflict: 'user_id,provider' },
    )
    .select()
    .single();
  if (upsertError || !account) {
    return new Response(upsertError?.message ?? 'Could not save connected account', { status: 500, headers: corsHeaders });
  }

  // Google access tokens are typically valid for 1 hour; sync-inbox refreshes
  // proactively using the stored refresh_token, so a conservative estimate here is fine.
  const expiresAt = new Date(Date.now() + 3500 * 1000).toISOString();

  const { error: tokenError } = await admin.from('email_account_tokens').upsert({
    connected_account_id: account.id,
    access_token,
    refresh_token,
    expires_at: expiresAt,
  });
  if (tokenError) return new Response(tokenError.message, { status: 500, headers: corsHeaders });

  return new Response(JSON.stringify({ provider: 'google', email: userinfo.email, connected: true }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
