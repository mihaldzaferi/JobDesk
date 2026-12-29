# JobDesk

An inbox that puts the email you need to answer first.

JobDesk connects to Gmail, uses AI to work out which emails need an answer and by when, and sorts the inbox by importance. An email can be turned into a task with a deadline and a priority.

<p>
  <img src="https://mihaldzaferi.github.io/jd-inbox.jpg" width="30%" alt="Inbox sorted by importance">
  <img src="https://mihaldzaferi.github.io/jd-dashboard.jpg" width="30%" alt="Dashboard with open tasks">
  <img src="https://mihaldzaferi.github.io/jd-tasks.jpg" width="30%" alt="Task list with priorities and deadlines">
</p>

*Shown with sample emails.*

## How the sorting works

1. `sync-inbox` fetches the 25 latest emails from Gmail and stores the new ones.
2. `analyze-emails` sends the subject, sender and preview text to Claude Haiku. It returns a deadline if there is one, an urgency score from 0 to 100, a category, and whether the email needs an answer. The full email is never sent.
3. The app calculates the order itself in [`lib/priority.ts`](lib/priority.ts): 60% deadline and 40% urgency. Emails that don't need an answer get half the score.

## Built with

- **App:** Expo, React Native, TypeScript, Expo Router
- **Backend:** Supabase (auth, Postgres, edge functions)
- **Integrations:** Gmail API with Google OAuth (read-only), Anthropic API

## Run it

```bash
npm install
cp .env.example .env   # add your Supabase URL and anon key
npx expo start --web
```

The database, Google sign-in and AI sorting need some setup first. Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase project, then follow [SETUP.md](SETUP.md). Signing in with Google on a phone needs a development build, since it doesn't work in Expo Go.

## Status

A working app and a personal project. It isn't in the app stores.

## License

MIT
