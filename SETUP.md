# Phase 2 setup: Google sign-in + Gmail sync

Phase 1 (email/password auth + tasks) only needed Supabase. Phase 2 adds
"Continue with Google" as both a sign-in method and Gmail read access, plus
AI-sorted inbox — that needs a Google Cloud OAuth client, some Supabase
config, and an Anthropic API key.

## 1. Google Cloud Console

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create/select a project.
2. **APIs & Services → Library** → enable the **Gmail API**.
3. **APIs & Services → OAuth consent screen**:
   - User type: External.
   - Add the scope `.../auth/gmail.readonly` (it's a "sensitive" scope — you'll see a warning, that's expected).
   - While the app is in "Testing" publish status, add your own Google account under **Test users** — otherwise Google will refuse to let you sign in with it.
4. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application** (not "Android"/"iOS" — Supabase's Auth server does the token exchange server-side, which needs a client secret, so this must be a confidential client).
   - Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Save the **Client ID** and **Client Secret** somewhere safe (e.g. a password manager or your `.env` — never commit them).

## 2. Supabase Dashboard

1. **Authentication → Sign In / Providers → Google**: enable it, paste the Client ID and Client Secret from step 1.
2. **Authentication → URL Configuration → Redirect URLs**: add `jobdesk://**` (for the native app) and whatever local/deployed web URL you test from (e.g. `http://localhost:8081/**`).
3. **SQL Editor**: run [supabase/phase2.sql](supabase/phase2.sql) (not schema.sql again — your project already has the Phase 1 tables).
4. **Edge Function secrets** — these are separate from the Google OAuth *client* config in step 1, because `sync-inbox` calls Google's token-refresh endpoint directly (that also needs the client secret):
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase secrets set GOOGLE_CLIENT_ID=<client-id> GOOGLE_CLIENT_SECRET=<client-secret> ANTHROPIC_API_KEY=<your-anthropic-api-key>
   ```
5. **Deploy the Edge Functions**:
   ```bash
   supabase functions deploy store-google-tokens
   supabase functions deploy sync-inbox
   supabase functions deploy analyze-emails
   ```

## 3. Anthropic API key

`ANTHROPIC_API_KEY` above is a **separate credential** from any Claude subscription — get one from [console.anthropic.com](https://console.anthropic.com) (Settings → API Keys). `analyze-emails` uses it to classify synced emails with Claude Haiku 4.5; a typical sync batch costs roughly $0.01–0.02.

## 4. Testing

- **Web is the easy path**: `npx expo start --web` — the Google OAuth redirect is a normal browser redirect, no extra setup needed.
- **Native (iOS/Android) needs a dev client**: the custom `jobdesk://` redirect scheme can't be registered inside Expo Go. You'll need `npx expo run:ios` / `npx expo run:android` (or an EAS dev build) once you test on a device or simulator — this doesn't require a paid Apple/Google developer account for local builds.
