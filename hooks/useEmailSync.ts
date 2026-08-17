import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export function useEmailSync() {
  const [syncing, setSyncing] = useState(false);

  async function syncInbox() {
    setSyncing(true);
    const { data, error } = await supabase.functions.invoke('sync-inbox');
    setSyncing(false);
    return { data, error };
  }

  return { syncInbox, syncing };
}
