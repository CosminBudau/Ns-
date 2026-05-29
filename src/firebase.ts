import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  updateDoc,
  arrayUnion,
  Unsubscribe,
} from 'firebase/firestore';
import { UserProfile, Group, Entry } from './types';

// ============================================================
// 🔧 REPLACE WITH YOUR FIREBASE CONFIG
// 1. Go to https://console.firebase.google.com
// 2. Create a new project (or use existing)
// 3. Add a Web app (</> icon)
// 4. Enable Anonymous Authentication:
//    Authentication → Sign-in method → Anonymous → Enable
// 5. Create Firestore Database in test mode
// 6. Copy the config below and paste here
// ============================================================
const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const db = getFirestore(app);

export const isFirebaseConfigured = (): boolean =>
  firebaseConfig.apiKey !== 'YOUR_API_KEY';

// ─── Auth ────────────────────────────────────────────────────

export const signInAnon = (): Promise<User> =>
  signInAnonymously(auth).then((cred) => cred.user);

export const onAuthChange = (cb: (user: User | null) => void): Unsubscribe =>
  onAuthStateChanged(auth, cb);

// ─── Date helpers ────────────────────────────────────────────

export const toDateString = (d: Date = new Date()): string =>
  d.toISOString().slice(0, 10);

export const getWeekStart = (): string => {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return toDateString(new Date(d.setDate(diff)));
};

export const getMonthStart = (): string =>
  toDateString(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

export const getYearStart = (): string =>
  `${new Date().getFullYear()}-01-01`;

// ─── Users ───────────────────────────────────────────────────

export const createUserProfile = async (
  uid: string,
  name: string
): Promise<void> => {
  await setDoc(doc(db, 'users', uid), {
    name,
    groupId: null,
    createdAt: serverTimestamp(),
  });
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    id: uid,
    name: d.name,
    groupId: d.groupId ?? null,
    createdAt: (d.createdAt as Timestamp)?.toDate() ?? new Date(),
  };
};

export const updateUserName = async (uid: string, name: string): Promise<void> => {
  await updateDoc(doc(db, 'users', uid), { name });
};

// ─── Groups ──────────────────────────────────────────────────

const generateInviteCode = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

export const createGroup = async (groupName: string, userId: string, userName: string): Promise<Group> => {
  let inviteCode = generateInviteCode();
  // Ensure uniqueness
  let existing = await getDocs(query(collection(db, 'groups'), where('inviteCode', '==', inviteCode)));
  while (!existing.empty) {
    inviteCode = generateInviteCode();
    existing = await getDocs(query(collection(db, 'groups'), where('inviteCode', '==', inviteCode)));
  }

  const groupRef = doc(collection(db, 'groups'));
  const groupData = {
    name: groupName,
    members: [userId],
    memberNames: { [userId]: userName },
    inviteCode,
    createdAt: serverTimestamp(),
  };
  await setDoc(groupRef, groupData);
  await updateDoc(doc(db, 'users', userId), { groupId: groupRef.id });

  return {
    id: groupRef.id,
    name: groupName,
    members: [userId],
    memberNames: { [userId]: userName },
    inviteCode,
    createdAt: new Date(),
  };
};

export const joinGroup = async (
  inviteCode: string,
  userId: string,
  userName: string
): Promise<Group> => {
  const code = inviteCode.toUpperCase().trim();
  const snap = await getDocs(query(collection(db, 'groups'), where('inviteCode', '==', code)));
  if (snap.empty) throw new Error('Codice non trovato. Controlla e riprova.');

  const groupDoc = snap.docs[0];
  const d = groupDoc.data();

  if (d.members.includes(userId)) {
    return {
      id: groupDoc.id,
      name: d.name,
      members: d.members,
      memberNames: d.memberNames ?? {},
      inviteCode: d.inviteCode,
      createdAt: (d.createdAt as Timestamp)?.toDate() ?? new Date(),
    };
  }

  await updateDoc(groupDoc.ref, {
    members: arrayUnion(userId),
    [`memberNames.${userId}`]: userName,
  });
  await updateDoc(doc(db, 'users', userId), { groupId: groupDoc.id });

  return {
    id: groupDoc.id,
    name: d.name,
    members: [...d.members, userId],
    memberNames: { ...(d.memberNames ?? {}), [userId]: userName },
    inviteCode: d.inviteCode,
    createdAt: (d.createdAt as Timestamp)?.toDate() ?? new Date(),
  };
};

export const getGroup = async (groupId: string): Promise<Group | null> => {
  const snap = await getDoc(doc(db, 'groups', groupId));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    id: snap.id,
    name: d.name,
    members: d.members ?? [],
    memberNames: d.memberNames ?? {},
    inviteCode: d.inviteCode,
    createdAt: (d.createdAt as Timestamp)?.toDate() ?? new Date(),
  };
};

export const leaveGroup = async (groupId: string, userId: string): Promise<void> => {
  const groupRef = doc(db, 'groups', groupId);
  const snap = await getDoc(groupRef);
  if (!snap.exists()) return;
  const d = snap.data();
  const newMembers = (d.members as string[]).filter((m) => m !== userId);
  const newNames = { ...(d.memberNames ?? {}) };
  delete newNames[userId];

  if (newMembers.length === 0) {
    await deleteDoc(groupRef);
  } else {
    await updateDoc(groupRef, { members: newMembers, memberNames: newNames });
  }
  await updateDoc(doc(db, 'users', userId), { groupId: null });
};

export const subscribeGroup = (
  groupId: string,
  cb: (group: Group | null) => void
): Unsubscribe =>
  onSnapshot(doc(db, 'groups', groupId), (snap) => {
    if (!snap.exists()) { cb(null); return; }
    const d = snap.data();
    cb({
      id: snap.id,
      name: d.name,
      members: d.members ?? [],
      memberNames: d.memberNames ?? {},
      inviteCode: d.inviteCode,
      createdAt: (d.createdAt as Timestamp)?.toDate() ?? new Date(),
    });
  });

// ─── Entries ─────────────────────────────────────────────────

export const addEntry = async (userId: string, groupId: string): Promise<string> => {
  const ref = await addDoc(collection(db, 'entries'), {
    userId,
    groupId,
    timestamp: serverTimestamp(),
    date: toDateString(),
  });
  return ref.id;
};

export const undoLastEntry = async (userId: string): Promise<boolean> => {
  const today = toDateString();
  const snap = await getDocs(
    query(
      collection(db, 'entries'),
      where('userId', '==', userId),
      where('date', '==', today),
      orderBy('timestamp', 'desc'),
      limit(1)
    )
  );
  if (snap.empty) return false;
  await deleteDoc(snap.docs[0].ref);
  return true;
};

export const subscribeGroupEntries = (
  groupId: string,
  startDate: string,
  cb: (entries: Entry[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, 'entries'),
    where('groupId', '==', groupId),
    where('date', '>=', startDate),
    orderBy('date', 'desc')
  );
  return onSnapshot(q, (snap) => {
    const entries: Entry[] = snap.docs.map((d) => ({
      id: d.id,
      userId: d.data().userId,
      groupId: d.data().groupId,
      timestamp: (d.data().timestamp as Timestamp)?.toDate() ?? new Date(),
      date: d.data().date,
    }));
    cb(entries);
  });
};

export const getUserEntriesForYear = async (
  userId: string
): Promise<Entry[]> => {
  const yearStart = getYearStart();
  const snap = await getDocs(
    query(
      collection(db, 'entries'),
      where('userId', '==', userId),
      where('date', '>=', yearStart),
      orderBy('date', 'asc')
    )
  );
  return snap.docs.map((d) => ({
    id: d.id,
    userId: d.data().userId,
    groupId: d.data().groupId,
    timestamp: (d.data().timestamp as Timestamp)?.toDate() ?? new Date(),
    date: d.data().date,
  }));
};

export const getAllUserEntries = async (userId: string): Promise<Entry[]> => {
  const snap = await getDocs(
    query(
      collection(db, 'entries'),
      where('userId', '==', userId),
      orderBy('date', 'asc')
    )
  );
  return snap.docs.map((d) => ({
    id: d.id,
    userId: d.data().userId,
    groupId: d.data().groupId,
    timestamp: (d.data().timestamp as Timestamp)?.toDate() ?? new Date(),
    date: d.data().date,
  }));
};
