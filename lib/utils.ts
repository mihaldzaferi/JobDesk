import { Alert, Platform } from 'react-native';

// Alert.alert() is a no-op on react-native-web (no dialog, no callback ever
// fires), so any destructive action gated behind an Alert.alert button would
// silently do nothing on web. window.confirm is the web equivalent.
export function confirm(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getDueStatus(dueDate: string | null, status: 'todo' | 'in_progress' | 'done'): 'done' | 'overdue' | 'due_soon' | 'upcoming' | 'no_date' {
  if (status === 'done') return 'done';
  if (!dueDate) return 'no_date';
  const now = new Date();
  const due = new Date(dueDate);
  const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 2) return 'due_soon';
  return 'upcoming';
}
