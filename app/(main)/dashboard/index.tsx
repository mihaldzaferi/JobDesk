import React, { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, SafeAreaView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useTasks } from '@/hooks/useTasks';
import { useEmails } from '@/hooks/useEmails';
import { useConnectedAccounts } from '@/hooks/useConnectedAccounts';
import { useEmailSync } from '@/hooks/useEmailSync';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconBadge } from '@/components/ui/IconBadge';
import { colors, spacing, typography, radius } from '@/lib/theme';
import { formatDate, getDueStatus } from '@/lib/utils';
import { computeImportance } from '@/lib/priority';
import { Task, EmailCacheEntry } from '@/types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const PRIORITY_VARIANT = { low: 'neutral', medium: 'primary', high: 'warning', urgent: 'danger' } as const;
const DUE_VARIANT = { done: 'success', overdue: 'danger', due_soon: 'warning', upcoming: 'neutral', no_date: 'neutral' } as const;
const DUE_LABEL = { done: 'Done', overdue: 'Overdue', due_soon: 'Due soon', upcoming: 'Upcoming', no_date: 'No due date' } as const;
const DUE_ACCENT = { done: colors.success, overdue: colors.danger, due_soon: colors.warning, upcoming: colors.neutral[200], no_date: colors.neutral[200] };

function FeaturedStat({ icon, value, label, onPress }: { icon: IconName; value: number; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <Card style={styles.featuredCard}>
        <IconBadge name={icon} color={colors.primary} backgroundColor={colors.primaryLight} size={26} />
        <View style={styles.featuredText}>
          <Text style={styles.featuredValue}>{value}</Text>
          <Text style={styles.featuredLabel}>{label}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.neutral[300]} />
      </Card>
    </TouchableOpacity>
  );
}

function MiniStat({ icon, label, value, tint, accent, onPress }: { icon: IconName; label: string; value: string | number; tint: string; accent: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.miniStatWrap} onPress={onPress} activeOpacity={0.8}>
      <Card style={styles.miniStatCard}>
        <IconBadge name={icon} color={accent} backgroundColor={tint} size={16} />
        <Text style={styles.miniStatValue}>{value}</Text>
        <Text style={styles.miniStatLabel} numberOfLines={1}>{label}</Text>
      </Card>
    </TouchableOpacity>
  );
}

function Section({ icon, title, onSeeAll, children }: { icon: IconName; title: string; onSeeAll: () => void; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Ionicons name={icon} size={16} color={colors.neutral[400]} />
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function EmptyRow({ icon, tint, accent, text }: { icon: IconName; tint: string; accent: string; text: string }) {
  return (
    <Card style={styles.emptyRow}>
      <IconBadge name={icon} color={accent} backgroundColor={tint} size={22} />
      <Text style={styles.emptyRowText}>{text}</Text>
    </Card>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { tasks, loading: tasksLoading, refetch: refetchTasks } = useTasks(profile?.id);
  const { emails, loading: emailsLoading, refetch: refetchEmails } = useEmails(profile?.id);
  const { accounts, refetch: refetchAccounts } = useConnectedAccounts(profile?.id);
  const { syncInbox, syncing } = useEmailSync();

  useFocusEffect(useCallback(() => { refetchTasks(); refetchEmails(); refetchAccounts(); }, [refetchTasks, refetchEmails, refetchAccounts]));

  const connected = accounts.length > 0;
  const openTasks = tasks.filter(t => t.status !== 'done');
  const overdueTasks = tasks.filter(t => getDueStatus(t.due_date, t.status) === 'overdue');
  const actionableEmails = emails.filter(e => e.is_actionable === true);
  const upcomingTasks = openTasks.slice(0, 4);
  const topEmails = emails.slice(0, 3);
  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  async function handleSync() {
    await syncInbox();
    refetchEmails();
    refetchAccounts();
  }

  function renderTaskRow(task: Task) {
    const dueStatus = getDueStatus(task.due_date, task.status);
    return (
      <TouchableOpacity key={task.id} onPress={() => router.push(`/(main)/tasks/${task.id}`)} activeOpacity={0.8}>
        <Card style={[styles.itemCard, { borderLeftWidth: 3, borderLeftColor: DUE_ACCENT[dueStatus] }]}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle} numberOfLines={1}>{task.title}</Text>
            <View style={styles.badgeRow}>
              <Badge label={task.priority} variant={PRIORITY_VARIANT[task.priority]} />
              <Badge label={task.due_date ? `${DUE_LABEL[dueStatus]} · ${formatDate(task.due_date)}` : DUE_LABEL[dueStatus]} variant={DUE_VARIANT[dueStatus]} />
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.neutral[300]} />
        </Card>
      </TouchableOpacity>
    );
  }

  function renderEmailRow(email: EmailCacheEntry) {
    const importance = Math.round(computeImportance(email));
    const accent = importance >= 70 ? colors.danger : importance >= 40 ? colors.warning : colors.neutral[200];
    return (
      <TouchableOpacity key={email.id} onPress={() => router.push(`/(main)/inbox/${email.id}`)} activeOpacity={0.8}>
        <Card style={[styles.itemCard, { borderLeftWidth: 3, borderLeftColor: accent }]}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle} numberOfLines={1}>{email.subject ?? '(no subject)'}</Text>
            <Text style={styles.itemSubtitle} numberOfLines={1}>{email.sender_name ?? email.sender_email ?? 'Unknown sender'}</Text>
            <View style={styles.badgeRow}>
              <Badge label={`${importance}`} variant={importance >= 70 ? 'danger' : importance >= 40 ? 'warning' : 'neutral'} />
              {email.category && <Badge label={email.category} variant="neutral" />}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.neutral[300]} />
        </Card>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={tasksLoading || emailsLoading} onRefresh={() => { refetchTasks(); refetchEmails(); refetchAccounts(); }} tintColor={colors.white} />}
      >
        <View style={styles.hero}>
          <View style={styles.heroDecorTopRight} />
          <View style={styles.heroDecorBottomLeft} />
          <Text style={styles.heroDate}>{today}</Text>
          <Text style={styles.heroGreeting}>Hello, {firstName}</Text>
          <Text style={styles.heroSubtitle}>
            {openTasks.length} open task{openTasks.length === 1 ? '' : 's'} · {actionableEmails.length} email{actionableEmails.length === 1 ? '' : 's'} need attention
          </Text>
        </View>

        <View style={styles.statsArea}>
          <FeaturedStat icon="checkbox-outline" value={openTasks.length} label="Open tasks" onPress={() => router.push('/(main)/tasks')} />
          <View style={styles.miniStatsRow}>
            <MiniStat icon="time-outline" label="Overdue" value={overdueTasks.length} tint={colors.dangerLight} accent={colors.danger} onPress={() => router.push('/(main)/tasks')} />
            <MiniStat icon="flash-outline" label="Actionable" value={actionableEmails.length} tint={colors.warningLight} accent={colors.warning} onPress={() => router.push('/(main)/inbox')} />
            <MiniStat
              icon="mail-outline"
              label={connected ? 'Synced' : 'Connect'}
              value={connected ? emails.length : '–'}
              tint={connected ? colors.successLight : colors.neutral[100]}
              accent={connected ? colors.success : colors.neutral[400]}
              onPress={() => router.push(connected ? '/(main)/inbox' : '/(main)/settings')}
            />
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Button label="+ New Task" onPress={() => router.push('/(main)/tasks/new')} style={styles.actionBtn} />
          {connected && <Button label="Sync Inbox" variant="secondary" loading={syncing} onPress={handleSync} style={styles.actionBtn} />}
        </View>

        <Section icon="checkbox-outline" title="Upcoming tasks" onSeeAll={() => router.push('/(main)/tasks')}>
          {upcomingTasks.length === 0 ? (
            <EmptyRow icon="checkmark-done-circle-outline" tint={colors.successLight} accent={colors.success} text="You're all caught up. No open tasks." />
          ) : (
            upcomingTasks.map(renderTaskRow)
          )}
        </Section>

        <Section icon="mail-outline" title="Priority inbox" onSeeAll={() => router.push('/(main)/inbox')}>
          {!connected ? (
            <EmptyRow icon="mail-outline" tint={colors.primaryLight} accent={colors.primary} text="Connect Gmail in Settings to see your inbox here." />
          ) : topEmails.length === 0 ? (
            <EmptyRow icon="sync-outline" tint={colors.neutral[100]} accent={colors.neutral[400]} text="Nothing synced yet. Pull to refresh." />
          ) : (
            topEmails.map(renderEmailRow)
          )}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing.xl },
  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
    position: 'relative',
  },
  heroDecorTopRight: {
    position: 'absolute', top: -40, right: -30, width: 140, height: 140, borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroDecorBottomLeft: {
    position: 'absolute', bottom: -50, left: -40, width: 120, height: 120, borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  heroDate: { ...typography.label, color: colors.primaryLight, letterSpacing: 1 },
  heroGreeting: { fontSize: 26, fontWeight: '700', color: colors.white, marginTop: spacing.xs },
  heroSubtitle: { ...typography.body, color: colors.primaryLight, marginTop: spacing.xs },
  statsArea: { paddingHorizontal: spacing.lg, marginTop: -spacing.xl, gap: spacing.sm },
  featuredCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featuredText: { flex: 1 },
  featuredValue: { fontSize: 30, fontWeight: '700', color: colors.neutral[900], lineHeight: 34 },
  featuredLabel: { ...typography.bodySmall },
  miniStatsRow: { flexDirection: 'row', gap: spacing.sm },
  miniStatWrap: { flex: 1 },
  miniStatCard: { gap: spacing.xs, alignItems: 'flex-start' },
  miniStatValue: { fontSize: 18, fontWeight: '700', color: colors.neutral[900] },
  miniStatLabel: { ...typography.caption },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, marginTop: spacing.lg },
  actionBtn: { flex: 1 },
  section: { marginTop: spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sectionTitle: { ...typography.h3, fontSize: 16 },
  seeAll: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
  sectionBody: { gap: spacing.sm },
  itemCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemInfo: { flex: 1, gap: spacing.xs },
  itemTitle: { ...typography.h3, fontSize: 15 },
  itemSubtitle: { ...typography.bodySmall },
  badgeRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  emptyRow: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.sm },
  emptyRowText: { ...typography.body, color: colors.neutral[500], textAlign: 'center' },
});
