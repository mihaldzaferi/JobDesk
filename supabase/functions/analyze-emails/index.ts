// Batch-classifies unanalyzed emails_cache rows for a user via Claude Haiku 4.5.
// Internal-only: invoked by sync-inbox with the service-role key, never by clients.
// Haiku 4.5 does not support `thinking` or `output_config.effort` — omit both.
import { createClient } from 'npm:@supabase/supabase-js@2';
import Anthropic from 'npm:@anthropic-ai/sdk';

const BATCH_SIZE = 50;

Deno.serve(async (req) => {
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (req.headers.get('Authorization') !== `Bearer ${serviceRoleKey}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { user_id } = await req.json();
  if (!user_id) return new Response('Missing user_id', { status: 400 });

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(supabaseUrl, serviceRoleKey);

  const { data: emails } = await admin
    .from('emails_cache')
    .select('id, subject, sender_name, sender_email, snippet, received_at')
    .eq('user_id', user_id)
    .is('analyzed_at', null)
    .limit(BATCH_SIZE);

  if (!emails || emails.length === 0) {
    return new Response(JSON.stringify({ analyzed: 0 }), { headers: { 'Content-Type': 'application/json' } });
  }

  const anthropic = new Anthropic();

  const emailList = emails.map(e => ({
    email_id: e.id,
    subject: e.subject,
    sender: e.sender_name ?? e.sender_email,
    snippet: e.snippet,
    received_at: e.received_at,
  }));

  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 4096,
    system:
      'You triage a personal inbox. For each email, decide whether it needs action, when (if ever) it is due, how urgent it is, and what category it belongs to. Base deadline_date only on what the email states or clearly implies — never invent one.',
    messages: [
      { role: 'user', content: `Classify each of these emails.\n\n${JSON.stringify(emailList, null, 2)}` },
    ],
    tools: [
      {
        name: 'classify_emails',
        description: 'Return a classification result for every email_id provided, in the same order.',
        input_schema: {
          type: 'object',
          properties: {
            results: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  email_id: { type: 'string' },
                  is_actionable: {
                    type: 'boolean',
                    description: 'Does this email require the recipient to do something (vs. FYI/newsletter/notification)?',
                  },
                  deadline_date: {
                    type: 'string',
                    description: 'ISO date YYYY-MM-DD if a deadline is stated or clearly implied. Omit this field if there is none.',
                  },
                  urgency_score: { type: 'integer', description: '0-100, how time-sensitive/important this email is' },
                  category: { type: 'string', description: 'short label, e.g. invoice, meeting, newsletter, personal, notification, receipt' },
                },
                required: ['email_id', 'is_actionable', 'urgency_score', 'category'],
              },
            },
          },
          required: ['results'],
        },
      },
    ],
    tool_choice: { type: 'tool', name: 'classify_emails' },
  });

  const toolUse = response.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');
  const results = ((toolUse?.input as { results?: Record<string, unknown>[] })?.results) ?? [];

  let analyzed = 0;
  for (const r of results) {
    const { error } = await admin
      .from('emails_cache')
      .update({
        is_actionable: r.is_actionable ?? null,
        deadline_date: r.deadline_date ?? null,
        urgency_score: r.urgency_score ?? null,
        category: r.category ?? null,
        analyzed_at: new Date().toISOString(),
      })
      .eq('id', r.email_id as string);
    if (!error) analyzed++;
  }

  return new Response(JSON.stringify({ analyzed }), { headers: { 'Content-Type': 'application/json' } });
});
