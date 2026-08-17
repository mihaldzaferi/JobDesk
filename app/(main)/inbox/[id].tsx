import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Linking, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEmail } from '@/hooks/useEmails';
import { useAuth } from '@/hooks/useAuth';
import { useTasks } from '@/hooks/useTasks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/lib/theme';
import { formatDate } from '@/lib/utils';
import { computeImportance } from '@/lib/priority';

export default function EmailDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { email, loading } = useEmail(id);
  const { profile } = useAuth();
  const { createTask } = useTasks(profile?.id);

  function handleOpenInGmail() {
    if (!email) return;
    Linking.openURL(`https://mail.google.com/mail/u/0/#inbox/${email.provider_message_id}`);
  }

  async function handleConvertToTask() {
    if (!email) return;
    const { error } = await createTask({
      title: email.subject ?? '(no subject)',
      description: email.snippet ?? undefined,
      due_date: email.deadline_date,
      priority: (email.urgency_score ?? 0) >= 70 ? 'urgent' : (email.urgency_score ?? 0) >= 40 ? 'high' : 'medium',
      source_email_id: email.id,
    });
    if (error) Alert.alert('Could not create task', error.message);
    else {
      Alert.alert('Task created', undefined, [{ text: 'OK', onPress: () => router.push('/(main)/tasks') }]);
    }
  }

  if (loading || !email) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const importance = Math.round(computeImportance(email));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.subject}>{email.subject ?? '(no subject)'}</Text>
      <Text style={styles.sender}>{email.sender_name ?? email.sender_email}</Text>
      <Text style={styles.date}>{formatDate(email.received_at)}</Text>

      {email.analyzed_at && (
        <View style={styles.badgeRow}>
          <Badge label={`Importance ${importance}`} variant={importance >= 70 ? 'danger' : importance >= 40 ? 'warning' : 'neutral'} />
          {email.category && <Badge label={email.category} variant="neutral" />}
          {email.deadline_date && <Badge label={`Due ${formatDate(email.deadline_date)}`} variant="primary" />}
          {email.is_actionable === false && <Badge label="FYI only" variant="neutral" />}
        </View>
      )}

      <Text style={styles.snippet}>{email.snippet}</Text>

      <View style={styles.actions}>
        <Button label="Open in Gmail" onPress={handleOpenInGmail} variant="secondary" />
        <Button label="Convert to Task" onPress={handleConvertToTask} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.sm },
  backBtn: { marginBottom: spacing.md },
  backText: { ...typography.body, color: colors.primary, fontWeight: '600' },
  subject: { ...typography.h2 },
  sender: { ...typography.body, color: colors.neutral[700], marginTop: spacing.xs },
  date: { ...typography.bodySmall },
  badgeRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap', marginTop: spacing.sm },
  snippet: { ...typography.body, marginTop: spacing.md, lineHeight: 22 },
  actions: { gap: spacing.sm, marginTop: spacing.xl },
});
