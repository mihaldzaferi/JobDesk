import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTask, useTasks } from '@/hooks/useTasks';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography, radius } from '@/lib/theme';
import { confirm } from '@/lib/utils';
import { TaskPriority, TaskStatus } from '@/types';

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuth();
  const { task, loading: loadingTask, refetch } = useTask(id);
  const { updateTask, deleteTask } = useTasks(profile?.id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description ?? '');
    setDueDate(task.due_date ?? '');
    setPriority(task.priority);
    setStatus(task.status);
  }, [task]);

  async function handleSave() {
    if (!id) return;
    if (!title.trim()) { Alert.alert('Please enter a title'); return; }
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) { Alert.alert('Due date must be in YYYY-MM-DD format'); return; }
    setSaving(true);
    const { error } = await updateTask(id, {
      title: title.trim(),
      description: description.trim() || null,
      due_date: dueDate || null,
      priority,
      status,
    });
    setSaving(false);
    if (error) Alert.alert('Could not save task', error.message);
    else { refetch(); router.back(); }
  }

  function handleDelete() {
    if (!id) return;
    confirm('Delete task', 'This cannot be undone.', 'Delete', async () => {
      const { error } = await deleteTask(id);
      if (error) Alert.alert('Could not delete task', error.message);
      else router.back();
    });
  }

  if (loadingTask || !task) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Edit Task</Text>
        </View>

        <View style={styles.form}>
          <Input label="Title" value={title} onChangeText={setTitle} />
          <Input label="Description" value={description} onChangeText={setDescription} multiline numberOfLines={3} />
          <Input label="Due date" value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD (optional)" autoCapitalize="none" />

          <View style={styles.chipContainer}>
            <Text style={styles.chipLabel}>Priority</Text>
            <View style={styles.chipRow}>
              {PRIORITIES.map(p => (
                <TouchableOpacity key={p} onPress={() => setPriority(p)} style={[styles.chip, priority === p && styles.chipActive]}>
                  <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.chipContainer}>
            <Text style={styles.chipLabel}>Status</Text>
            <View style={styles.chipRow}>
              {STATUSES.map(s => (
                <TouchableOpacity key={s.value} onPress={() => setStatus(s.value)} style={[styles.chip, status === s.value && styles.chipActive]}>
                  <Text style={[styles.chipText, status === s.value && styles.chipTextActive]}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <Button label="Save Changes" onPress={handleSave} loading={saving} style={styles.submitBtn} />
          <Button label="Delete Task" onPress={handleDelete} variant="danger" style={styles.deleteBtn} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  content: { flexGrow: 1, padding: spacing.lg, paddingTop: spacing.xxl },
  header: { marginBottom: spacing.xl },
  backBtn: { marginBottom: spacing.lg },
  backText: { ...typography.body, color: colors.primary, fontWeight: '600' },
  title: { ...typography.h1 },
  form: { gap: spacing.md },
  chipContainer: { gap: spacing.xs },
  chipLabel: { ...typography.label },
  chipRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.neutral[200], backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.bodySmall, color: colors.neutral[700], textTransform: 'capitalize' },
  chipTextActive: { color: colors.white, fontWeight: '600' },
  submitBtn: { marginTop: spacing.sm },
  deleteBtn: { marginTop: spacing.xs },
});
