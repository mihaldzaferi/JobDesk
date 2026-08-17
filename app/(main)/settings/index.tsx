import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, Alert } from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { useConnectedAccounts } from '@/hooks/useConnectedAccounts';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { colors, spacing, typography } from '@/lib/theme';
import { confirm, formatDate } from '@/lib/utils';

export default function SettingsScreen() {
  const { profile, signOut } = useAuth();
  const { accounts, refetch, disconnect } = useConnectedAccounts(profile?.id);
  const { signInWithGoogle, loading: connecting } = useGoogleAuth();

  function handleSignOut() {
    confirm('Sign out', 'Are you sure you want to sign out?', 'Sign out', signOut);
  }

  async function handleConnectGoogle() {
    const { error } = await signInWithGoogle();
    if (error) Alert.alert('Could not connect Google', error.message);
    else refetch();
  }

  function handleDisconnect(id: string) {
    confirm('Disconnect account', 'Stop syncing this inbox?', 'Disconnect', () => disconnect(id));
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <View style={styles.content}>
        <Card style={styles.profileCard}>
          <Text style={styles.name}>{profile?.full_name ?? 'You'}</Text>
          <Text style={styles.email}>{profile?.email}</Text>
        </Card>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Connected Accounts</Text>
          {accounts.map(account => (
            <Card key={account.id} style={styles.accountCard}>
              <View style={styles.accountInfo}>
                <Text style={styles.accountEmail}>{account.provider_account_email}</Text>
                {account.needs_reconnect ? (
                  <Badge label="Needs reconnect" variant="danger" />
                ) : (
                  <Text style={styles.accountMeta}>
                    {account.last_synced_at ? `Last synced ${formatDate(account.last_synced_at)}` : 'Not synced yet'}
                  </Text>
                )}
              </View>
              <Button label="Disconnect" onPress={() => handleDisconnect(account.id)} variant="ghost" size="sm" />
            </Card>
          ))}
          <Button label="Connect Gmail" onPress={handleConnectGoogle} loading={connecting} variant="secondary" />
        </View>

        <Button label="Sign Out" onPress={handleSignOut} variant="danger" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: spacing.md },
  title: { ...typography.h2, fontSize: 24 },
  content: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.lg },
  profileCard: { gap: spacing.xs },
  name: { ...typography.h3 },
  email: { ...typography.bodySmall },
  section: { gap: spacing.sm },
  sectionLabel: { ...typography.label },
  accountCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  accountInfo: { gap: 2 },
  accountEmail: { ...typography.body, fontWeight: '600' },
  accountMeta: { ...typography.caption },
});
