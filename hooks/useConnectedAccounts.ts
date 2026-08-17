import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { ConnectedAccount } from '@/types';

export function useConnectedAccounts(userId?: string) {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAccounts = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data } = await supabase.from('connected_accounts').select('*').eq('user_id', userId);
    setAccounts(data ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  async function disconnect(id: string) {
    const { error } = await supabase.from('connected_accounts').delete().eq('id', id);
    if (!error) fetchAccounts();
    return { error };
  }

  return { accounts, loading, refetch: fetchAccounts, disconnect };
}
