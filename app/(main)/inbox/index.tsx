import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, SafeAreaView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useConnectedAccounts } from '@/hooks/useConnectedAccounts';
import { useEmails } from '@/hooks/useEmails';
import { useEmailSync } from '@/hooks/useEmailSync';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconBadge } from '@/components/ui/IconBadge';
import { colors, spacing, typography } from '@/lib/theme';
import { formatDate } from '@/lib/utils';
import { computeImportance } from '@/lib/priority';
import { EmailCacheEntry } from '@/types';

function urgencyVariant(score: number): 'danger' | 'warning' | 'neutral' {
  if (score >= 70) return 'danger';
  if (score >= 40) return 'warning';
  return 'neutral';
}

export default function InboxScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { accounts, loading: accountsLoading, refetch: refetchAccounts } = useConnectedAccounts(profile?.id);
  const { emails, loading: emailsLoading, refetch: refetchEmails } = useEmails(profile?.id);
  const { syncInbox, syncing } = useEmailSync();

  const connected = accounts.length > 0;

  useFocusEffect(useCallback(() => { refetchAccounts(); refetchEmails(); }, [refetchAccounts, refetchEmails]));

  async function handleRefresh() {
    if (!connected) return;
    await syncInbox();
    refetchEmails();
    refetchAccounts();
  }

  function renderEmail({ item }: { item: EmailCacheEntry }) {
    const importance = Math.round(computeImportance(item));
    return (
      <TouchableOpacity onPress={() => router.push(`/(main)/inbox/${item.id}`)} activeOpacity={0.8}>
        <Card style={styles.emailCard}>
          <View style={styles.emailInfo}>
            <View style={styles.emailTopRow}>
              <Text style={styles.sender} numberOfLines={1}>{item.sender_name ?? item.sender_email ?? 'Unknown sender'}</Text>
              <Text style={styles.date}>{formatDate(item.received_at)}</Text>
            </View>
            <Text style={styles.subject} numberOfLines={1}>{item.subject ?? '(no subject)'}</Text>
            <Text style={styles.snippet} numberOfLines={2}>{item.snippet}</Text>
            <View style={styles.badgeRow}>
              {item.analyzed_at ? (
                <>
                  <Badge label={`${importance}`} variant={urgencyVariant(importance)} />
                  {item.category && <Badge label={item.category} variant="neutral" />}
                  {item.deadline_date && <Badge label={formatDate(item.deadline_date)} variant="primary" />}
                </>
              ) : (
                <Badge label="Analyzing…" variant="neutral" />
              )}
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>Inbox</Text>
            <Text style={styles.subtitle}>Sorted by importance</Text>
          </View>
          {connected && (
            <Button label="Sync now" onPress={handleRefresh} loading={syncing} variant="secondary" size="sm" />
          )}
        </View>
      </View>

      {!connected && !accountsLoading ? (
        <View style={styles.empty}>
          <IconBadge name="mail-outline" color={colors.primary} backgroundColor={colors.primaryLight} size={28} />
          <Text style={styles.emptyTitle}>Connect your Gmail</Text>
          <Text style={styles.emptyBody}>Link your Google account in Settings to see your inbox sorted by importance here.</Text>
          <Button label="Go to Settings" onPress={() => router.push('/(main)/settings')} style={styles.emptyBtn} />
        </View>
      ) : (
        <FlatList
          data={emails}
          keyExtractor={item => item.id}
          renderItem={renderEmail}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={syncing || emailsLoading} onRefresh={handleRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            !emailsLoading ? (
              <View style={styles.empty}>
                <IconBadge name="checkmark-done-circle-outline" color={colors.success} backgroundColor={colors.successLight} size={28} />
                <Text style={styles.emptyTitle}>Nothing here yet</Text>
                <Text style={styles.emptyBody}>Pull to refresh to sync your inbox.</Text>
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: spacing.md },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.h2, fontSize: 24 },
  subtitle: { ...typography.body, color: colors.neutral[500], marginTop: 2 },
  list: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  emailCard: { gap: spacing.xs },
  emailInfo: { gap: spacing.xs },
  emailTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sender: { ...typography.h3, fontSize: 15, flex: 1, marginRight: spacing.sm },
  date: { ...typography.caption },
  subject: { ...typography.body, fontWeight: '600' },
  snippet: { ...typography.bodySmall },
  badgeRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs, flexWrap: 'wrap' },
  empty: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.md, paddingHorizontal: spacing.xl },
  emptyTitle: { ...typography.h3 },
  emptyBody: { ...typography.body, color: colors.neutral[500], textAlign: 'center' },
  emptyBtn: { marginTop: spacing.md, minWidth: 180 },
});
