import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/lib/theme';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!fullName || !email || !password) { Alert.alert('Please fill in all fields'); return; }
    if (password !== confirm) { Alert.alert('Passwords do not match'); return; }
    if (password.length < 6) { Alert.alert('Password must be at least 6 characters'); return; }
    setLoading(true);
    const { error } = await signUp(email.trim().toLowerCase(), password, fullName.trim());
    setLoading(false);
    if (error) Alert.alert('Registration failed', error.message);
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join JobDesk today</Text>
        </View>

        <View style={styles.form}>
          <Input label="Full Name" value={fullName} onChangeText={setFullName} autoCapitalize="words" placeholder="Jane Smith" autoComplete="name" />
          <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" autoComplete="email" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" />
          <Input label="Confirm Password" value={confirm} onChangeText={setConfirm} secureTextEntry placeholder="Repeat your password" />
          <Button label="Create Account" onPress={handleRegister} loading={loading} style={styles.submitBtn} />
        </View>

        <TouchableOpacity onPress={() => router.push('/(auth)/login')} style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? <Text style={styles.link}>Sign in</Text></Text>
        </TouchableOpacity>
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
  subtitle: { ...typography.body, color: colors.neutral[500], marginTop: spacing.xs },
  form: { gap: spacing.md },
  submitBtn: { marginTop: spacing.sm },
  footer: { alignItems: 'center', marginTop: spacing.xl },
  footerText: { ...typography.body, color: colors.neutral[500] },
  link: { color: colors.primary, fontWeight: '600' },
});
