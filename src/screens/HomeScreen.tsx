import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { COLORS, RADIUS, SHADOWS } from '../theme';

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export default function HomeScreen() {
  const { userName, group, todayCount, leaderboard, addEntry, undoLastEntry, userId } = useApp();
  const [adding, setAdding] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [lastAdded, setLastAdded] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const countAnim = useRef(new Animated.Value(1)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;

  const myRank = leaderboard.find((l) => l.userId === userId);

  const animatePoop = useCallback(() => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.35,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 3,
        tension: 200,
      }),
    ]).start();

    Animated.sequence([
      Animated.timing(countAnim, {
        toValue: 1.4,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(countAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, countAnim]);

  const handleAdd = useCallback(async () => {
    if (adding || !group) return;
    setAdding(true);
    animatePoop();
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await addEntry();
      setLastAdded(true);
    } finally {
      setAdding(false);
    }
  }, [adding, group, addEntry, animatePoop]);

  const handleUndo = useCallback(async () => {
    if (undoing) return;
    setUndoing(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await undoLastEntry();
      setLastAdded(false);
    } finally {
      setUndoing(false);
    }
  }, [undoing, undoLastEntry]);

  const today = new Date().toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <LinearGradient colors={['#0f0720', '#160a2e', '#0f0720']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.greeting}>Ciao, {userName ?? ''}! 👋</Text>
            <Text style={styles.date}>{today}</Text>
          </View>

          {/* Counter card */}
          <View style={[styles.counterCard, SHADOWS.card]}>
            <Text style={styles.counterLabel}>Oggi hai fatto</Text>
            <Animated.Text
              style={[styles.counterNumber, { transform: [{ scale: countAnim }] }]}
            >
              {todayCount}
            </Animated.Text>
            <Text style={styles.counterUnit}>
              {todayCount === 1 ? 'cacca' : 'cacche'} 💩
            </Text>

            {myRank && group && (
              <View style={styles.rankBadge}>
                <Text style={styles.rankText}>
                  {MEDAL[myRank.rank] ?? `#${myRank.rank}`} posto nel gruppo
                </Text>
              </View>
            )}
          </View>

          {/* Big poop button */}
          <View style={styles.buttonArea}>
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity
                style={[styles.poopButton, !group && styles.poopButtonDisabled, SHADOWS.button]}
                onPress={handleAdd}
                disabled={adding || !group}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#7c3aed', '#9333ea', '#a855f7']}
                  style={styles.poopGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.poopEmoji}>💩</Text>
                  {adding && (
                    <ActivityIndicator
                      size="small"
                      color="#fff"
                      style={styles.loadingOverlay}
                    />
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <Text style={styles.buttonHint}>
              {group ? 'Premi per aggiungere una cacca!' : 'Unisciti a un gruppo per iniziare'}
            </Text>

            {todayCount > 0 && (
              <TouchableOpacity
                style={styles.undoButton}
                onPress={handleUndo}
                disabled={undoing}
              >
                {undoing ? (
                  <ActivityIndicator size="small" color={COLORS.textMuted} />
                ) : (
                  <Text style={styles.undoText}>↩ Annulla ultima</Text>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Mini leaderboard */}
          {group && leaderboard.length > 0 && (
            <View style={[styles.miniLeaderboard, SHADOWS.card]}>
              <Text style={styles.sectionTitle}>🏆 Classifica di oggi</Text>
              {leaderboard.slice(0, 5).map((item) => (
                <View
                  key={item.userId}
                  style={[
                    styles.leaderRow,
                    item.userId === userId && styles.leaderRowMe,
                  ]}
                >
                  <Text style={styles.leaderRank}>
                    {MEDAL[item.rank] ?? `${item.rank}.`}
                  </Text>
                  <Text
                    style={[
                      styles.leaderName,
                      item.userId === userId && styles.leaderNameMe,
                    ]}
                    numberOfLines={1}
                  >
                    {item.userName}
                    {item.userId === userId ? ' (tu)' : ''}
                  </Text>
                  <Text style={styles.leaderCount}>{item.count} 💩</Text>
                </View>
              ))}
            </View>
          )}

          {!group && (
            <View style={[styles.noGroupCard, SHADOWS.card]}>
              <Text style={styles.noGroupEmoji}>👥</Text>
              <Text style={styles.noGroupTitle}>Nessun gruppo</Text>
              <Text style={styles.noGroupText}>
                Vai nella scheda "Gruppo" per creare o unirti a un gruppo di amici e
                iniziare a competere!
              </Text>
            </View>
          )}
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
  header: {
    marginTop: 16,
    marginBottom: 20,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  date: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  counterCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 28,
  },
  counterLabel: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  counterNumber: {
    fontSize: 96,
    fontWeight: '900',
    color: COLORS.text,
    lineHeight: 100,
  },
  counterUnit: {
    fontSize: 22,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 4,
  },
  rankBadge: {
    marginTop: 16,
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  rankText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  buttonArea: {
    alignItems: 'center',
    marginBottom: 28,
  },
  poopButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    overflow: 'hidden',
  },
  poopButtonDisabled: { opacity: 0.5 },
  poopGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  poopEmoji: { fontSize: 72 },
  loadingOverlay: {
    position: 'absolute',
    bottom: 24,
  },
  buttonHint: {
    marginTop: 16,
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  undoButton: {
    marginTop: 14,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  undoText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  miniLeaderboard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 16,
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    marginBottom: 4,
  },
  leaderRowMe: {
    backgroundColor: COLORS.cardLight,
    borderWidth: 1,
    borderColor: COLORS.primary + '44',
  },
  leaderRank: { fontSize: 20, width: 36 },
  leaderName: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  leaderNameMe: { color: COLORS.primaryLight },
  leaderCount: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '700',
  },
  noGroupCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noGroupEmoji: { fontSize: 48, marginBottom: 12 },
  noGroupTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  noGroupText: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
