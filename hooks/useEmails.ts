import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { EmailCacheEntry } from '@/types';
import { sortByImportance } from '@/lib/priority';

export function useEmails(userId?: string) {
  const [emails, setEmails] = useState<EmailCacheEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEmails = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data } = await supabase
      .from('emails_cache')
      .select('*')
      .eq('user_id', userId)
      .order('received_at', { ascending: false });
    setEmails(sortByImportance(data ?? []));
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchEmails(); }, [fetchEmails]);

  return { emails, loading, refetch: fetchEmails };
}

export function useEmail(emailId?: string) {
  const [email, setEmail] = useState<EmailCacheEntry | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchEmail = useCallback(async () => {
    if (!emailId) return;
    setLoading(true);
    const { data } = await supabase.from('emails_cache').select('*').eq('id', emailId).single();
    setEmail(data);
    setLoading(false);
  }, [emailId]);

  useEffect(() => { fetchEmail(); }, [fetchEmail]);

  return { email, loading, refetch: fetchEmail };
}
