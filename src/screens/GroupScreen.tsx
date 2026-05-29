import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Share,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { COLORS, RADIUS, SHADOWS } from '../theme';
import { createGroup, joinGroup, leaveGroup } from '../firebase';

export default function GroupScreen() {
  const { userId, userName, userProfile, group, refreshGroup } = useApp();
  const [mode, setMode] = useState<'idle' | 'create' | 'join'>('idle');
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!userId || !userName) return;
    const trimmed = groupName.trim();
    if (trimmed.length < 2) { setError('Nome gruppo troppo corto'); return; }
    setLoading(true);
    setError('');
    try {
      await createGroup(trimmed, userId, userName);
      await refreshGroup();
      setMode('idle');
      setGroupName('');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message ?? 'Errore nella creazione');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!userId || !userName) return;
    const code = inviteCode.trim().toUpperCase();
    if (code.length !== 6) { setError('Il codice deve essere di 6 caratteri'); return; }
    setLoading(true);
    setError('');
    try {
      await joinGroup(code, userId, userName);
      await refreshGroup();
      setMode('idle');
      setInviteCode('');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message ?? 'Codice non trovato');
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = () => {
    if (!userId || !group) return;
    Alert.alert(
      'Lascia il gruppo',
      `Vuoi davvero lasciare "${group.name}"?`,
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Lascia',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await leaveGroup(group.id, userId);
              await refreshGroup();
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleShareCode = async () => {
    if (!group) return;
    await Share.share({
      message: `Unisciti al mio gruppo su CaccoMeter! 💩\nNome: ${group.name}\nCodice: ${group.inviteCode}\n\nDownload: CaccoMeter app`,
      title: 'Unisciti a CaccoMeter!',
    });
  };

  if (!group) {
    return (
      <LinearGradient colors={['#0f0720', '#160a2e', '#0f0720']} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            <ScrollView
              contentContainerStyle={styles.scroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.title}>👥 Gruppo</Text>
              <Text style={styles.subtitle}>
                Crea o unisciti a un gruppo per sfidare i tuoi amici!
              </Text>

              {mode === 'idle' && (
                <View style={styles.modeContainer}>
                  <TouchableOpacity
                    style={[styles.modeCard, SHADOWS.card]}
                    onPress={() => { setMode('create'); setError(''); }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.modeEmoji}>✨</Text>
                    <Text style={styles.modeTitle}>Crea un gruppo</Text>
                    <Text style={styles.modeDesc}>
                      Crea un nuovo gruppo e invita i tuoi amici
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modeCard, SHADOWS.card]}
                    onPress={() => { setMode('join'); setError(''); }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.modeEmoji}>🔑</Text>
                    <Text style={styles.modeTitle}>Unisciti a un gruppo</Text>
                    <Text style={styles.modeDesc}>
                      Hai un codice invite? Usalo per entrare nel gruppo
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {mode === 'create' && (
                <View style={[styles.formCard, SHADOWS.card]}>
                  <Text style={styles.formTitle}>✨ Nuovo gruppo</Text>
                  <Text style={styles.formLabel}>Nome del gruppo</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Es. La Gang del Bagno 💩"
                    placeholderTextColor={COLORS.textMuted}
                    value={groupName}
                    onChangeText={(t) => { setGroupName(t); setError(''); }}
                    maxLength={30}
                    autoCapitalize="words"
                    autoFocus
                  />
                  {error ? <Text style={styles.error}>{error}</Text> : null}
                  <View style={styles.formButtons}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => { setMode('idle'); setError(''); setGroupName(''); }}
                    >
                      <Text style={styles.cancelText}>Annulla</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.primaryButton, (!groupName.trim() || loading) && styles.buttonDisabled]}
                      onPress={handleCreate}
                      disabled={!groupName.trim() || loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.primaryButtonText}>Crea 🚀</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {mode === 'join' && (
                <View style={[styles.formCard, SHADOWS.card]}>
                  <Text style={styles.formTitle}>🔑 Unisciti</Text>
                  <Text style={styles.formLabel}>Codice invite (6 caratteri)</Text>
                  <TextInput
                    style={[styles.input, styles.codeInput]}
                    placeholder="AB1234"
                    placeholderTextColor={COLORS.textMuted}
                    value={inviteCode}
                    onChangeText={(t) => { setInviteCode(t.toUpperCase()); setError(''); }}
                    maxLength={6}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    autoFocus
                  />
                  {error ? <Text style={styles.error}>{error}</Text> : null}
                  <View style={styles.formButtons}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => { setMode('idle'); setError(''); setInviteCode(''); }}
                    >
                      <Text style={styles.cancelText}>Annulla</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.primaryButton, (inviteCode.length !== 6 || loading) && styles.buttonDisabled]}
                      onPress={handleJoin}
                      disabled={inviteCode.length !== 6 || loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.primaryButtonText}>Entra 🎉</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  // Group exists
  const memberCount = group.members.length;

  return (
    <LinearGradient colors={['#0f0720', '#160a2e', '#0f0720']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>👥 Gruppo</Text>

          {/* Group card */}
          <View style={[styles.groupCard, SHADOWS.card]}>
            <View style={styles.groupHeader}>
              <View>
                <Text style={styles.groupName}>{group.name}</Text>
                <Text style={styles.groupMeta}>
                  {memberCount} {memberCount === 1 ? 'membro' : 'membri'}
                </Text>
              </View>
              <View style={styles.inviteBox}>
                <Text style={styles.inviteLabel}>Codice invite</Text>
                <Text style={styles.inviteCode}>{group.inviteCode}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.shareButton}
              onPress={handleShareCode}
              activeOpacity={0.8}
            >
              <Text style={styles.shareButtonText}>📤 Condividi codice con gli amici</Text>
            </TouchableOpacity>
          </View>

          {/* Members list */}
          <View style={[styles.membersCard, SHADOWS.card]}>
            <Text style={styles.sectionTitle}>👤 Membri</Text>
            {group.members.map((uid) => {
              const name = group.memberNames[uid] ?? 'Utente';
              const isMe = uid === userId;
              return (
                <View key={uid} style={[styles.memberRow, isMe && styles.memberRowMe]}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>{name[0]?.toUpperCase()}</Text>
                  </View>
                  <Text style={[styles.memberName, isMe && styles.memberNameMe]}>
                    {name}
                    {isMe ? ' (tu)' : ''}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Leave button */}
          <TouchableOpacity
            style={[styles.leaveButton, loading && styles.buttonDisabled]}
            onPress={handleLeave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.danger} size="small" />
            ) : (
              <Text style={styles.leaveText}>🚪 Lascia il gruppo</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textMuted,
    marginBottom: 24,
    lineHeight: 21,
  },
  modeContainer: { gap: 14 },
  modeCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeEmoji: { fontSize: 36, marginBottom: 8 },
  modeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  modeDesc: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.cardLight,
    borderRadius: RADIUS.md,
    padding: 14,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  codeInput: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
    paddingVertical: 18,
  },
  error: {
    color: COLORS.danger,
    fontSize: 13,
    marginBottom: 8,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.textMuted,
    fontWeight: '600',
    fontSize: 15,
  },
  primaryButton: {
    flex: 2,
    padding: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  buttonDisabled: { opacity: 0.5 },
  // Group view
  groupCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  groupName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    maxWidth: 180,
  },
  groupMeta: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  inviteBox: {
    backgroundColor: COLORS.cardLight,
    borderRadius: RADIUS.md,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary + '44',
  },
  inviteLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inviteCode: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primaryLight,
    letterSpacing: 3,
  },
  shareButton: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.md,
    padding: 14,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  shareButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  membersCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 14,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
    marginBottom: 4,
    gap: 12,
  },
  memberRowMe: {
    backgroundColor: COLORS.cardLight,
    borderWidth: 1,
    borderColor: COLORS.primary + '33',
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  memberNameMe: { color: COLORS.primaryLight },
  leaveButton: {
    borderRadius: RADIUS.md,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.danger + '44',
    backgroundColor: COLORS.danger + '11',
  },
  leaveText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 15,
  },
});
