import React, { useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, RADIUS, SHADOWS } from '../theme';
import { getAllUserEntries } from '../firebase';
import { Entry, MonthlyStats } from '../types';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 48;
const MONTHS_IT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

interface PersonalStats {
  totalEver: number;
  todayCount: number;
  dailyAvg: number;
  bestDay: number;
  bestDayDate: string;
  currentStreak: number;
  longestStreak: number;
  thisMonth: number;
  thisYear: number;
  monthlyData: MonthlyStats[];
}

const computeStats = (allEntries: Entry[], userId: string): PersonalStats => {
  const myEntries = allEntries.filter((e) => e.userId === userId);
  const today = new Date().toISOString().slice(0, 10);
  const yearStr = String(new Date().getFullYear());
  const monthStr = today.slice(0, 7);

  // Count by date
  const byDate: Record<string, number> = {};
  for (const e of myEntries) {
    byDate[e.date] = (byDate[e.date] ?? 0) + 1;
  }

  const dates = Object.keys(byDate).sort();
  const totalEver = myEntries.length;
  const todayCount = byDate[today] ?? 0;
  const thisMonth = myEntries.filter((e) => e.date.startsWith(monthStr)).length;
  const thisYear = myEntries.filter((e) => e.date.startsWith(yearStr)).length;

  // Daily average (over days that exist)
  const uniqueDays = dates.length;
  const dailyAvg = uniqueDays > 0 ? Math.round((totalEver / uniqueDays) * 10) / 10 : 0;

  // Best day
  let bestDay = 0;
  let bestDayDate = '';
  for (const [d, c] of Object.entries(byDate)) {
    if (c > bestDay) { bestDay = c; bestDayDate = d; }
  }

  // Current streak (consecutive days up to today)
  let currentStreak = 0;
  const checkDate = new Date();
  while (true) {
    const ds = checkDate.toISOString().slice(0, 10);
    if (byDate[ds] && byDate[ds] > 0) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else break;
  }

  // Longest streak
  let longestStreak = 0;
  let tempStreak = 0;
  for (let i = 0; i < dates.length; i++) {
    if (i === 0) { tempStreak = 1; continue; }
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const diff = (curr.getTime() - prev.getTime()) / 86400000;
    if (diff === 1) {
      tempStreak++;
      if (tempStreak > longestStreak) longestStreak = tempStreak;
    } else {
      tempStreak = 1;
    }
  }
  if (tempStreak > longestStreak) longestStreak = tempStreak;

  // Monthly breakdown for current year
  const monthlyData: MonthlyStats[] = MONTHS_IT.map((label, i) => {
    const monthKey = `${yearStr}-${String(i + 1).padStart(2, '0')}`;
    const count = myEntries.filter((e) => e.date.startsWith(monthKey)).length;
    return { month: i + 1, count, label };
  });

  return {
    totalEver,
    todayCount,
    dailyAvg,
    bestDay,
    bestDayDate,
    currentStreak,
    longestStreak,
    thisMonth,
    thisYear,
    monthlyData,
  };
};

const formatDate = (dateStr: string): string => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
};

function BarChart({ data }: { data: MonthlyStats[] }) {
  const maxVal = Math.max(...data.map((d) => d.count), 1);
  const barWidth = (CHART_WIDTH - data.length * 4) / data.length;

  return (
    <View style={chartStyles.container}>
      <View style={chartStyles.bars}>
        {data.map((item, i) => {
          const heightPct = item.count / maxVal;
          const isCurrentMonth = i === new Date().getMonth();
          return (
            <View key={i} style={[chartStyles.barWrapper, { width: barWidth }]}>
              <Text style={chartStyles.barValue}>{item.count > 0 ? item.count : ''}</Text>
              <View style={chartStyles.barTrack}>
                <LinearGradient
                  colors={isCurrentMonth ? ['#9333ea', '#c084fc'] : ['#3b1a6b', '#6b3aa0']}
                  style={[chartStyles.bar, { height: `${Math.max(heightPct * 100, item.count > 0 ? 4 : 0)}%` }]}
                />
              </View>
              <Text style={[chartStyles.barLabel, isCurrentMonth && chartStyles.barLabelActive]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: {
    marginTop: 8,
    height: 160,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  barWrapper: {
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barValue: {
    fontSize: 9,
    color: COLORS.textMuted,
    marginBottom: 2,
    fontWeight: '600',
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    maxHeight: 110,
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 9,
    color: COLORS.textMuted,
    marginTop: 4,
    fontWeight: '600',
  },
  barLabelActive: {
    color: COLORS.primaryLight,
  },
});

function StatCard({
  icon,
  label,
  value,
  sub,
  highlight,
}: {
  icon: string;
  label: string;
  value: string | number;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <View style={[styles.statCard, highlight && styles.statCardHighlight, SHADOWS.card]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </View>
  );
}

export default function StatsScreen() {
  const { userId, entries, group } = useApp();
  const [allEntries, setAllEntries] = useState<Entry[]>([]);
  const [loadingAll, setLoadingAll] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setLoadingAll(true);
    getAllUserEntries(userId)
      .then(setAllEntries)
      .catch(() => {})
      .finally(() => setLoadingAll(false));
  }, [userId]);

  const stats = useMemo(() => {
    if (!userId || allEntries.length === 0) return null;
    return computeStats(allEntries, userId);
  }, [allEntries, userId]);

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
          <Text style={styles.title}>📊 Le mie statistiche</Text>
          <Text style={styles.subtitle}>{today}</Text>

          {loadingAll ? (
            <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 40 }} />
          ) : !stats || stats.totalEver === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📊</Text>
              <Text style={styles.emptyTitle}>Nessun dato ancora</Text>
              <Text style={styles.emptyText}>
                {group
                  ? 'Inizia ad aggiungere delle cacche per vedere le statistiche!'
                  : 'Unisciti a un gruppo e inizia a tracciare!'}
              </Text>
            </View>
          ) : (
            <>
              {/* Primary stats grid */}
              <View style={styles.grid2}>
                <StatCard
                  icon="💩"
                  label="Oggi"
                  value={stats.todayCount}
                  highlight={stats.todayCount > 0}
                />
                <StatCard icon="📅" label="Questo mese" value={stats.thisMonth} />
                <StatCard icon="📆" label="Quest'anno" value={stats.thisYear} />
                <StatCard icon="🏆" label="Totale storico" value={stats.totalEver} />
              </View>

              {/* Secondary stats */}
              <View style={styles.grid2}>
                <StatCard
                  icon="📈"
                  label="Media giornaliera"
                  value={stats.dailyAvg}
                />
                <StatCard
                  icon="🎖️"
                  label="Record giornaliero"
                  value={stats.bestDay}
                  sub={stats.bestDayDate ? formatDate(stats.bestDayDate) : undefined}
                />
                <StatCard
                  icon="🔥"
                  label="Serie attuale"
                  value={`${stats.currentStreak} giorni`}
                  highlight={stats.currentStreak > 2}
                />
                <StatCard
                  icon="⚡"
                  label="Serie più lunga"
                  value={`${stats.longestStreak} giorni`}
                />
              </View>

              {/* Yearly bar chart */}
              <View style={[styles.chartCard, SHADOWS.card]}>
                <Text style={styles.chartTitle}>
                  📅 Resoconto {new Date().getFullYear()}
                </Text>
                <Text style={styles.chartSubtitle}>
                  Cacche per mese
                </Text>
                <BarChart data={stats.monthlyData} />

                <View style={styles.yearSummary}>
                  <Text style={styles.yearSummaryText}>
                    🎯 Totale anno: <Text style={{ color: COLORS.primaryLight, fontWeight: '800' }}>{stats.thisYear} cacche</Text>
                  </Text>
                  {stats.dailyAvg > 0 && (
                    <Text style={styles.yearSummaryText}>
                      📊 Media: <Text style={{ color: COLORS.primaryLight, fontWeight: '800' }}>{stats.dailyAvg}/giorno</Text>
                    </Text>
                  )}
                </View>
              </View>
            </>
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
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 16,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 20,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statCardHighlight: {
    borderColor: COLORS.primary + '88',
    backgroundColor: COLORS.cardLight,
  },
  statIcon: { fontSize: 24, marginBottom: 6 },
  statValue: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  statSub: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  chartCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 2,
  },
  chartSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  yearSummary: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 4,
  },
  yearSummaryText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    paddingHorizontal: 20,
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
});
