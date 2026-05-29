import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  signInAnon,
  onAuthChange,
  createUserProfile,
  getUserProfile,
  updateUserName,
  getGroup,
  addEntry as fbAddEntry,
  undoLastEntry as fbUndo,
  subscribeGroupEntries,
  subscribeGroup,
  toDateString,
  getWeekStart,
  getMonthStart,
  getYearStart,
  isFirebaseConfigured,
} from '../firebase';
import { UserProfile, Group, Entry, LeaderboardEntry, TimeRange } from '../types';
import { User } from 'firebase/auth';
import { Unsubscribe } from 'firebase/firestore';

interface AppContextValue {
  userId: string | null;
  userName: string | null;
  userProfile: UserProfile | null;
  group: Group | null;
  loading: boolean;
  configError: boolean;
  todayCount: number;
  entries: Entry[];
  leaderboard: LeaderboardEntry[];
  leaderboardRange: TimeRange;
  setLeaderboardRange: (r: TimeRange) => void;
  setUserName: (name: string) => Promise<void>;
  addEntry: () => Promise<void>;
  undoLastEntry: () => Promise<void>;
  refreshGroup: () => Promise<void>;
}

const AppContext = createContext<AppContextValue>({} as AppContextValue);

export const useApp = (): AppContextValue => useContext(AppContext);

const RANGE_START: Record<TimeRange, () => string> = {
  today: toDateString,
  week: getWeekStart,
  month: getMonthStart,
  year: getYearStart,
};

const buildLeaderboard = (
  entries: Entry[],
  range: TimeRange,
  memberNames: Record<string, string>
): LeaderboardEntry[] => {
  const start = RANGE_START[range]();
  const today = toDateString();

  const filtered = entries.filter((e) => {
    if (range === 'today') return e.date === today;
    return e.date >= start && e.date <= today;
  });

  const counts: Record<string, number> = {};
  for (const e of filtered) {
    counts[e.userId] = (counts[e.userId] ?? 0) + 1;
  }

  return Object.entries(memberNames)
    .map(([uid, name]) => ({
      userId: uid,
      userName: name,
      count: counts[uid] ?? 0,
      rank: 0,
    }))
    .sort((a, b) => b.count - a.count)
    .map((item, i) => ({ ...item, rank: i + 1 }));
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [group, setGroup] = useState<Group | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState(false);
  const [leaderboardRange, setLeaderboardRange] = useState<TimeRange>('today');

  const unsubEntriesRef = useRef<Unsubscribe | null>(null);
  const unsubGroupRef = useRef<Unsubscribe | null>(null);

  const todayCount = entries.filter(
    (e) => e.userId === userId && e.date === toDateString()
  ).length;

  const leaderboard = group
    ? buildLeaderboard(entries, leaderboardRange, group.memberNames)
    : [];

  const subscribeToGroup = useCallback((groupId: string) => {
    unsubGroupRef.current?.();
    unsubEntriesRef.current?.();

    unsubGroupRef.current = subscribeGroup(groupId, (g) => setGroup(g));

    const yearStart = getYearStart();
    unsubEntriesRef.current = subscribeGroupEntries(groupId, yearStart, (e) =>
      setEntries(e)
    );
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setConfigError(true);
      setLoading(false);
      return;
    }

    const unsub = onAuthChange(async (user: User | null) => {
      if (!user) {
        try {
          await signInAnon();
        } catch {
          setLoading(false);
        }
        return;
      }

      setUserId(user.uid);

      let profile = await getUserProfile(user.uid);
      if (!profile) {
        const cachedName = await AsyncStorage.getItem('userName');
        if (cachedName) {
          await createUserProfile(user.uid, cachedName);
          profile = await getUserProfile(user.uid);
        }
      }

      if (profile) {
        setUserProfile(profile);
        if (profile.groupId) {
          subscribeToGroup(profile.groupId);
        }
      }

      setLoading(false);
    });

    return () => {
      unsub();
      unsubEntriesRef.current?.();
      unsubGroupRef.current?.();
    };
  }, [subscribeToGroup]);

  const setUserName = useCallback(
    async (name: string) => {
      if (!userId) return;
      await AsyncStorage.setItem('userName', name);
      const existing = await getUserProfile(userId);
      if (existing) {
        await updateUserName(userId, name);
      } else {
        await createUserProfile(userId, name);
      }
      const profile = await getUserProfile(userId);
      setUserProfile(profile ?? null);
    },
    [userId]
  );

  const addEntry = useCallback(async () => {
    if (!userId || !group) return;
    await fbAddEntry(userId, group.id);
  }, [userId, group]);

  const undoLastEntry = useCallback(async () => {
    if (!userId) return;
    await fbUndo(userId);
  }, [userId]);

  const refreshGroup = useCallback(async () => {
    if (!userId) return;
    const freshProfile = await getUserProfile(userId);
    if (!freshProfile) return;
    setUserProfile(freshProfile);
    if (freshProfile.groupId) {
      const g = await getGroup(freshProfile.groupId);
      setGroup(g);
      if (g) subscribeToGroup(g.id);
    } else {
      setGroup(null);
      setEntries([]);
      unsubEntriesRef.current?.();
      unsubGroupRef.current?.();
      unsubEntriesRef.current = null;
      unsubGroupRef.current = null;
    }
  }, [userId, subscribeToGroup]);

  return (
    <AppContext.Provider
      value={{
        userId,
        userName: userProfile?.name ?? null,
        userProfile,
        group,
        loading,
        configError,
        todayCount,
        entries,
        leaderboard,
        leaderboardRange,
        setLeaderboardRange,
        setUserName,
        addEntry,
        undoLastEntry,
        refreshGroup,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
