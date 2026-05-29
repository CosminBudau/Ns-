export interface UserProfile {
  id: string;
  name: string;
  groupId: string | null;
  createdAt: Date;
}

export interface Group {
  id: string;
  name: string;
  members: string[];
  memberNames: Record<string, string>;
  inviteCode: string;
  createdAt: Date;
}

export interface Entry {
  id: string;
  userId: string;
  groupId: string;
  timestamp: Date;
  date: string;
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  count: number;
  rank: number;
}

export interface MonthlyStats {
  month: number;
  count: number;
  label: string;
}

export type TimeRange = 'today' | 'week' | 'month' | 'year';
