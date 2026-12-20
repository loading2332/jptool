import type { Session } from '@supabase/supabase-js';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, radii, spacing, typography } from '@/theme';

import { getSupabaseClient } from './client';

type AuthMode = 'sign_in' | 'sign_up';

/**
 * 配置 Supabase 后，所有旅行数据都受 RLS 保护，因此客户端必须先有登录 session。
 * 未配置 Supabase 时直接放行，方便继续使用本地 mock 和离线演示。
 */
export function SupabaseAuthGate({ children }: { children: React.ReactNode }) {
  const client = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(client));

  useEffect(() => {
    if (!client) return undefined;
    let mounted = true;
    void client.auth.getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoading(false);
      });
    const { data: subscription } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setLoading(false);
    });
    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [client]);

  if (!client || session) return <>{children}</>;
  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.accent} />
        <Text style={styles.loadingText}>正在恢复登录状态…</Text>
      </View>
    );
  }
  return <AuthScreen client={client} />;
}

function AuthScreen({ client }: { client: NonNullable<ReturnType<typeof getSupabaseClient>> }) {
  const [mode, setMode] = useState<AuthMode>('sign_in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();

  async function submit() {
    const normalizedEmail = email.trim();
    if (!normalizedEmail || password.length < 6) {
      setMessage('请输入邮箱和至少 6 位密码。');
      return;
    }
    setBusy(true);
    setMessage(undefined);
    const result = mode === 'sign_in'
      ? await client.auth.signInWithPassword({ email: normalizedEmail, password })
      : await client.auth.signUp({ email: normalizedEmail, password });
    setBusy(false);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    if (mode === 'sign_up' && !result.data.session) {
      setMessage('注册成功。请先完成邮箱验证，再返回这里登录。');
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.eyebrow}>JpTool · 三人旅行空间</Text>
        <Text style={styles.title}>先登录，再一起改行程</Text>
        <Text style={styles.subtitle}>
          旅行数据只对成员开放。登录后，任务、计划状态和离线修改才能同步到同一趟旅行。
        </Text>
        <TextInput
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="邮箱"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          autoCapitalize="none"
          autoComplete="password"
          placeholder="密码（至少 6 位）"
          placeholderTextColor={colors.muted}
          secureTextEntry
          style={styles.input}
          value={password}
          onChangeText={setPassword}
        />
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Pressable disabled={busy} style={[styles.submit, busy && styles.disabled]} onPress={() => void submit()}>
          {busy ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.submitText}>{mode === 'sign_in' ? '登录旅行空间' : '创建账号'}</Text>}
        </Pressable>
        <Pressable onPress={() => { setMode(mode === 'sign_in' ? 'sign_up' : 'sign_in'); setMessage(undefined); }}>
          <Text style={styles.switchText}>{mode === 'sign_in' ? '还没有账号？创建一个' : '已经有账号？返回登录'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', padding: spacing.xl },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.lg, borderWidth: 1, gap: spacing.md, maxWidth: 520, padding: spacing.xl, width: '100%', alignSelf: 'center' },
  eyebrow: { color: colors.accent, fontSize: typography.label, fontWeight: '700', letterSpacing: 1 },
  title: { color: colors.ink, fontSize: typography.heading, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: typography.body, lineHeight: 24 },
  input: { backgroundColor: colors.surfaceMuted, borderRadius: radii.md, color: colors.ink, fontSize: typography.body, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  message: { color: colors.warning, fontSize: typography.label, lineHeight: 20 },
  submit: { alignItems: 'center', backgroundColor: colors.accent, borderRadius: radii.md, justifyContent: 'center', minHeight: 48, paddingHorizontal: spacing.lg },
  disabled: { opacity: 0.65 },
  submitText: { color: colors.surface, fontSize: typography.body, fontWeight: '700' },
  switchText: { color: colors.accent, fontSize: typography.label, fontWeight: '700', textAlign: 'center' },
  loading: { alignItems: 'center', backgroundColor: colors.canvas, flex: 1, gap: spacing.md, justifyContent: 'center' },
  loadingText: { color: colors.muted, fontSize: typography.label },
});
