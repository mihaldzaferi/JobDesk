// Supabase Edge Functions don't send CORS headers by default. Any function
// called directly from the browser (not server-to-server) needs these on
// every response, or the browser blocks the reply before JS ever sees it.
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
