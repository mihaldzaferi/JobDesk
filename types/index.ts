export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  source_email_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConnectedAccount {
  id: string;
  user_id: string;
  provider: 'google';
  provider_account_email: string;
  sync_cursor: string | null;
  last_synced_at: string | null;
  needs_reconnect: boolean;
  connected_at: string;
}

export interface EmailCacheEntry {
  id: string;
  user_id: string;
  connected_account_id: string;
  provider_message_id: string;
  subject: string | null;
  sender_name: string | null;
  sender_email: string | null;
  snippet: string | null;
  received_at: string;
  deadline_date: string | null;
  urgency_score: number | null;
  category: string | null;
  is_actionable: boolean | null;
  analyzed_at: string | null;
  created_at: string;
}
