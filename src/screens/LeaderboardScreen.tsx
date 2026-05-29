import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, RADIUS, SHADOWS } from '../theme';
import { TimeRange } from '../types';
import { toDateString, getWeekStart, getMonthStart, getYearStart } from '../firebase';

const TABS: { key: TimeRange; label: string; icon: string }[] = [
  { key: 'today', label: 'Oggi', icon: '☀️' },
  { key: 'week', label: 'Settimana', icon: '📅' },
  { key: 'month', label: 'Mese', icon: '🗓️' },
  { key: 'year', label: 'Anno', icon: '📆' },
];

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };
const MEDAL_COLOR: Record<number, string> = {
  1: '#ffd700',
  2: '#c0c0c0',
  3: '#cd7f32',
};

export default function LeaderboardScreen() {
  const { leaderboard, leaderboardRange, setLeaderboardRange, userId, group } = useApp();

  const rangeLabel = useMemo(() => {
    switch (leaderboardRange) {
      case 'today': return `Oggi, ${new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`;
      case 'week': return `Settimana dal ${new Date(getWeekStart()).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}`;
      case 'month': return new Date().toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
      case 'year': return String(new Date().getFullYear());
    }
  }, [leaderboardRange]);

  const topThree = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <LinearGradient colors={['#0f0720', '#160a2e', '#0f0720']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>🏆 Classifica</Text>
          {group && <Text style={styles.groupName}>{group.name}</Text>}
        </View>

        {/* Tabs */}
        <View style={styles.tabsRow}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, leaderboardRange === tab.key && styles.tabActive]}
              onPress={() => setLeaderboardRange(tab.key)}
              activeOpacity={0.7}
            >
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text style={[styles.tabLabel, leaderboardRange === tab.key && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.rangeLabel}>{rangeLabel}</Text>

        {!group ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>👥</Text>
            <Text style={styles.emptyTitle}>Nessun gruppo</Text>
            <Text style={styles.emptyText}>
              Unisciti a un gruppo per vedere la classifica!
            </Text>
          </View>
        ) : leaderboard.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>💩</Text>
            <Text style={styles.emptyTitle}>Nessuna cacca ancora</Text>
            <Text style={styles.emptyText}>
              Sii il primo a segnare una cacca in questo periodo!
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Podium for top 3 */}
            {topThree.length > 0 && (
              <View style={styles.podium}>
                {/* 2nd place (left) */}
                {topThree[1] && (
                  <View style={[styles.podiumItem, styles.podiumSecond]}>
                    <Text style={styles.podiumEmoji}>🥈</Text>
                    <Text style={styles.podiumName} numberOfLines={1}>
                      {topThree[1].userName}
                      {topThree[1].userId === userId ? '\n(tu)' : ''}
                    </Text>
                    <View style={[styles.podiumBlock, { height: 70, backgroundColor: COLORS.silver + '22' }]}>
                      <Text style={styles.podiumCount}>{topThree[1].count}</Text>
                      <Text style={styles.podiumUnit}>💩</Text>
                    </View>
                  </View>
                )}
                {/* 1st place (center) */}
                {topThree[0] && (
                  <View style={[styles.podiumItem, styles.podiumFirst]}>
                    <Text style={styles.podiumEmoji}>🥇</Text>
                    <Text style={styles.podiumName} numberOfLines={1}>
                      {topThree[0].userName}
                      {topThree[0].userId === userId ? '\n(tu)' : ''}
                    </Text>
                    <View style={[styles.podiumBlock, { height: 100, backgroundColor: COLORS.gold + '22' }]}>
                      <Text style={[styles.podiumCount, { fontSize: 32 }]}>{topThree[0].count}</Text>
                      <Text style={styles.podiumUnit}>💩</Text>
                    </View>
                  </View>
                )}
                {/* 3rd place (right) */}
                {topThree[2] && (
                  <View style={[styles.podiumItem, styles.podiumThird]}>
                    <Text style={styles.podiumEmoji}>🥉</Text>
                    <Text style={styles.podiumName} numberOfLines={1}>
                      {topThree[2].userName}
                      {topThree[2].userId === userId ? '\n(tu)' : ''}
                    </Text>
                    <View style={[styles.podiumBlock, { height: 50, backgroundColor: COLORS.bronze + '22' }]}>
                      <Text style={styles.podiumCount}>{topThree[2].count}</Text>
                      <Text style={styles.podiumUnit}>💩</Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Rest of leaderboard */}
            {rest.map((item) => (
              <View
                key={item.userId}
                style={[
                  styles.row,
                  SHADOWS.card,
                  item.userId === userId && styles.rowMe,
                ]}
              >
                <View style={styles.rowRankContainer}>
                  <Text style={styles.rowRank}>{item.rank}</Text>
                </View>
                <Text style={[styles.rowName, item.userId === userId && styles.rowNameMe]} numberOfLines={1}>
                  {item.userName}
                  {item.userId === userId ? ' (tu)' : ''}
                </Text>
                <View style={styles.rowCountContainer}>
                  <Text style={styles.rowCount}>{item.count}</Text>
                  <Text style={styles.rowCountUnit}>💩</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  groupName: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabIcon: { fontSize: 16 },
  tabLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  tabLabelActive: { color: '#fff' },
  rangeLabel: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: 12,
    fontWeight: '600',
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: 24,
    paddingHorizontal: 8,
    gap: 8,
  },
  podiumItem: {
    flex: 1,
    alignItems: 'center',
  },
  podiumFirst: { marginBottom: 0 },
  podiumSecond: { marginBottom: 0 },
  podiumThird: { marginBottom: 0 },
  podiumEmoji: { fontSize: 32, marginBottom: 4 },
  podiumName: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  podiumBlock: {
    width: '100%',
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  podiumCount: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
  },
  podiumUnit: { fontSize: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowMe: {
    borderColor: COLORS.primary + '66',
    backgroundColor: COLORS.cardLight,
  },
  rowRankContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowRank: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  rowName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  rowNameMe: { color: COLORS.primaryLight },
  rowCountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowCount: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  rowCountUnit: { fontSize: 18 },
});

// Expose these constants for use elsewhere
export { MEDAL_COLOR };
