import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useTasks } from '@/hooks/useTasks';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography, radius } from '@/lib/theme';
import { TaskPriority } from '@/types';

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

export default function NewTaskScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { createTask } = useTasks(profile?.id);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!title.trim()) { Alert.alert('Please enter a title'); return; }
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) { Alert.alert('Due date must be in YYYY-MM-DD format'); return; }
    setLoading(true);
    const { error } = await createTask({
      title: title.trim(),
      description: description.trim() || undefined,
      due_date: dueDate || null,
      priority,
    });
    setLoading(false);
    if (error) Alert.alert('Could not create task', error.message);
    else router.back();
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>New Task</Text>
        </View>

        <View style={styles.form}>
          <Input label="Title" value={title} onChangeText={setTitle} placeholder="Send invoice to client" autoFocus />
          <Input label="Description" value={description} onChangeText={setDescription} placeholder="Optional details" multiline numberOfLines={3} />
          <Input label="Due date" value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD (optional)" autoCapitalize="none" />

          <View style={styles.priorityContainer}>
            <Text style={styles.priorityLabel}>Priority</Text>
            <View style={styles.priorityRow}>
              {PRIORITIES.map(p => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPriority(p)}
                  style={[styles.priorityChip, priority === p && styles.priorityChipActive]}
                >
                  <Text style={[styles.priorityChipText, priority === p && styles.priorityChipTextActive]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <Button label="Create Task" onPress={handleCreate} loading={loading} style={styles.submitBtn} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, padding: spacing.lg, paddingTop: spacing.xxl },
  header: { marginBottom: spacing.xl },
  backBtn: { marginBottom: spacing.lg },
  backText: { ...typography.body, color: colors.primary, fontWeight: '600' },
  title: { ...typography.h1 },
  form: { gap: spacing.md },
  priorityContainer: { gap: spacing.xs },
  priorityLabel: { ...typography.label },
  priorityRow: { flexDirection: 'row', gap: spacing.sm },
  priorityChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.neutral[200], backgroundColor: colors.white },
  priorityChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  priorityChipText: { ...typography.bodySmall, color: colors.neutral[700], textTransform: 'capitalize' },
  priorityChipTextActive: { color: colors.white, fontWeight: '600' },
  submitBtn: { marginTop: spacing.sm },
});
