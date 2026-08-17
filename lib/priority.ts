import { EmailCacheEntry } from '@/types';

// deadline today/overdue ≈ 100, 14+ days out ≈ 0
function deadlineScore(deadlineDate: string | null): number {
  if (!deadlineDate) return 0;
  const daysUntil = Math.ceil((new Date(deadlineDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return Math.min(100, Math.max(0, 100 - daysUntil * (100 / 14)));
}

export function computeImportance(email: EmailCacheEntry): number {
  const urgency = email.urgency_score ?? 0;
  let importance = 0.6 * deadlineScore(email.deadline_date) + 0.4 * urgency;
  if (email.is_actionable === false) importance *= 0.5;
  return importance;
}

export function sortByImportance(emails: EmailCacheEntry[]): EmailCacheEntry[] {
  return [...emails].sort((a, b) => computeImportance(b) - computeImportance(a));
}
