import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Task, TaskPriority, TaskStatus } from '@/types';

export function useTasks(userId?: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTasks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('due_date', { ascending: true, nullsFirst: false });
    setTasks(data ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  async function createTask(input: { title: string; description?: string; due_date?: string | null; priority?: TaskPriority; source_email_id?: string }) {
    if (!userId) return { error: new Error('Not authenticated') };
    const { error } = await supabase.from('tasks').insert({
      user_id: userId,
      title: input.title,
      description: input.description || null,
      due_date: input.due_date || null,
      priority: input.priority ?? 'medium',
      source_email_id: input.source_email_id ?? null,
    });
    if (!error) fetchTasks();
    return { error };
  }

  async function updateTask(id: string, updates: Partial<Pick<Task, 'title' | 'description' | 'due_date' | 'priority' | 'status'>>) {
    const { error } = await supabase.from('tasks').update(updates).eq('id', id);
    if (!error) fetchTasks();
    return { error };
  }

  async function deleteTask(id: string) {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (!error) fetchTasks();
    return { error };
  }

  async function setStatus(id: string, status: TaskStatus) {
    return updateTask(id, { status });
  }

  return { tasks, loading, refetch: fetchTasks, createTask, updateTask, deleteTask, setStatus };
}

export function useTask(taskId?: string) {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTask = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    const { data } = await supabase.from('tasks').select('*').eq('id', taskId).single();
    setTask(data);
    setLoading(false);
  }, [taskId]);

  useEffect(() => { fetchTask(); }, [fetchTask]);

  return { task, loading, refetch: fetchTask };
}
