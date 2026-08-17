import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, SafeAreaView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useTasks } from '@/hooks/useTasks';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconBadge } from '@/components/ui/IconBadge';
import { colors, spacing, typography } from '@/lib/theme';
import { formatDate, getDueStatus } from '@/lib/utils';
import { Task } from '@/types';

const PRIORITY_VARIANT = { low: 'neutral', medium: 'primary', high: 'warning', urgent: 'danger' } as const;
const DUE_VARIANT = { done: 'success', overdue: 'danger', due_soon: 'warning', upcoming: 'neutral', no_date: 'neutral' } as const;
const DUE_LABEL = { done: 'Done', overdue: 'Overdue', due_soon: 'Due soon', upcoming: 'Upcoming', no_date: 'No due date' } as const;

export default function TasksScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { tasks, loading, refetch } = useTasks(profile?.id);

  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  function renderTask({ item }: { item: Task }) {
    const dueStatus = getDueStatus(item.due_date, item.status);
    return (
      <TouchableOpacity onPress={() => router.push(`/(main)/tasks/${item.id}`)} activeOpacity={0.8}>
        <Card style={styles.taskCard}>
          <View style={styles.taskInfo}>
            <Text style={styles.taskTitle} numberOfLines={1}>{item.title}</Text>
            <View style={styles.badgeRow}>
              <Badge label={item.priority} variant={PRIORITY_VARIANT[item.priority]} />
              <Badge label={item.due_date ? `${DUE_LABEL[dueStatus]} · ${formatDate(item.due_date)}` : DUE_LABEL[dueStatus]} variant={DUE_VARIANT[dueStatus]} />
            </View>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Card>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Tasks</Text>
          <Text style={styles.subtitle}>Everything on your plate</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/(main)/tasks/new')}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={tasks}
        keyExtractor={item => item.id}
        renderItem={renderTask}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor={colors.primary} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <IconBadge name="checkmark-done-circle-outline" color={colors.success} backgroundColor={colors.successLight} size={28} />
              <Text style={styles.emptyTitle}>No tasks yet</Text>
              <Text style={styles.emptyBody}>Add your first task to get started.</Text>
              <Button label="Add Task" onPress={() => router.push('/(main)/tasks/new')} style={styles.emptyBtn} />
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, paddingBottom: spacing.md },
  greeting: { ...typography.h2, fontSize: 24 },
  subtitle: { ...typography.body, color: colors.neutral[500], marginTop: 2 },
  addBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: 20 },
  addBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  list: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  taskCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  taskInfo: { flex: 1, gap: spacing.xs },
  taskTitle: { ...typography.h3, fontSize: 16 },
  badgeRow: { flexDirection: 'row', gap: spacing.xs },
  chevron: { fontSize: 22, color: colors.neutral[400] },
  empty: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.md },
  emptyTitle: { ...typography.h3 },
  emptyBody: { ...typography.body, color: colors.neutral[500], textAlign: 'center', paddingHorizontal: spacing.xl },
  emptyBtn: { marginTop: spacing.md, minWidth: 180 },
});
