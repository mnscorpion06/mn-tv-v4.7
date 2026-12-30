import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AvatarTone,
  CustomHomeRow,
  HouseholdProfile,
  LauncherSettings,
  RowGenreFilter,
  RowTypeFilter,
} from '../types/tv';

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const VALID_AVATAR_ID_RE = /^[a-z0-9-]{1,40}$/;

function sanitizeId(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return VALID_ID_RE.test(cleaned) ? cleaned : fallback;
}

function sanitizeAvatarId(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  return VALID_AVATAR_ID_RE.test(cleaned) ? cleaned : undefined;
}

function sanitizeStringList(list: string[], maxLen: number): string[] {
  return list
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 64))
    .slice(0, maxLen);
}

function sanitizeProgressMap(map: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  Object.entries(map)
    .slice(0, 50)
    .forEach(([k, v]) => {
      if (typeof k === 'string' && k.length > 0 && k.length <= 64 && typeof v === 'number') {
        out[k] = Math.max(0, Math.min(100, Math.round(v)));
      }
    });
  return out;
}

export interface CloudSnapshotData {
  settings: Partial<LauncherSettings>;
  profiles: HouseholdProfile[];
  customRows: CustomHomeRow[];
}

export async function loadCloudAccountData(uid: string): Promise<CloudSnapshotData | null> {
  const userPath = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      return null;
    }

    const d = userSnap.data();
    const settings: Partial<LauncherSettings> = {
      launcherStyle: d.launcherStyle,
      iconStyle: d.iconStyle,
      backdropStyle: d.backdropStyle,
      heroSourceFilter: d.heroSourceFilter,
      showHero: Boolean(d.showHero),
      showSeriesRow: Boolean(d.showSeriesRow),
      showAppsRow: Boolean(d.showAppsRow),
      showClockStatus: d.showClockStatus !== undefined ? Boolean(d.showClockStatus) : true,
      uiSoundsEnabled: d.uiSoundsEnabled !== undefined ? Boolean(d.uiSoundsEnabled) : true,
      activeProfileId: typeof d.activeProfileId === 'string' ? d.activeProfileId : 'living-room',
      pinnedAppIds: Array.isArray(d.pinnedAppIds) ? d.pinnedAppIds : [],
      hiddenAppIds: Array.isArray(d.hiddenAppIds) ? d.hiddenAppIds : [],
      appOrderIds: Array.isArray(d.appOrderIds) ? d.appOrderIds : [],
    };

    const profilesPath = `users/${uid}/profiles`;
    let profiles: HouseholdProfile[] = [];
    try {
      const profilesQ = query(
        collection(db, 'users', uid, 'profiles'),
        where('ownerId', '==', uid),
        limit(12)
      );
      const profilesSnap = await getDocs(profilesQ);
      profiles = profilesSnap.docs.map((snap) => {
        const p = snap.data();
        return {
          id: snap.id,
          name: typeof p.name === 'string' ? p.name : 'Viewer',
          avatarId: sanitizeAvatarId(typeof p.avatarId === 'string' ? p.avatarId : undefined),
          avatarTone: (p.avatarTone as AvatarTone) || 'cobalt',
          isKids: Boolean(p.isKids),
          watchLaterIds: Array.isArray(p.watchLaterIds) ? p.watchLaterIds : [],
          progressMap:
            p.progressMap && typeof p.progressMap === 'object'
              ? (p.progressMap as Record<string, number>)
              : {},
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, profilesPath);
    }

    const rowsPath = `users/${uid}/customRows`;
    let customRows: CustomHomeRow[] = [];
    try {
      const rowsQ = query(
        collection(db, 'users', uid, 'customRows'),
        where('ownerId', '==', uid),
        limit(12)
      );
      const rowsSnap = await getDocs(rowsQ);
      customRows = rowsSnap.docs
        .map((snap) => {
          const r = snap.data();
          return {
            id: snap.id,
            title: typeof r.title === 'string' ? r.title : 'Custom Row',
            filterGenre: (r.filterGenre as RowGenreFilter) || 'All',
            filterType: (r.filterType as RowTypeFilter) || 'all',
            enabled: Boolean(r.enabled),
            order: typeof r.order === 'number' ? r.order : 0,
          };
        })
        .sort((a, b) => a.order - b.order);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, rowsPath);
    }

    return { settings, profiles, customRows };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function saveUserLauncherConfig(
  uid: string,
  settings: LauncherSettings
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const mutableFields = {
    launcherStyle: settings.launcherStyle,
    iconStyle: settings.iconStyle,
    backdropStyle: settings.backdropStyle,
    heroSourceFilter: settings.heroSourceFilter,
    showHero: Boolean(settings.showHero),
    showSeriesRow: Boolean(settings.showSeriesRow),
    showAppsRow: Boolean(settings.showAppsRow),
    showClockStatus: Boolean(settings.showClockStatus),
    uiSoundsEnabled: Boolean(settings.uiSoundsEnabled),
    activeProfileId: sanitizeId(settings.activeProfileId, 'living-room'),
    pinnedAppIds: sanitizeStringList(settings.pinnedAppIds, 12),
    hiddenAppIds: sanitizeStringList(settings.hiddenAppIds, 12),
    appOrderIds: sanitizeStringList(settings.appOrderIds, 12),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudProfile(uid: string, profile: HouseholdProfile): Promise<void> {
  const safeId = sanitizeId(profile.id, 'profile');
  const path = `users/${uid}/profiles/${safeId}`;
  const ref = doc(db, 'users', uid, 'profiles', safeId);

  const safeAvatarId = sanitizeAvatarId(profile.avatarId);
  const mutableFields: Record<string, unknown> = {
    name: profile.name.trim().slice(0, 40) || 'Viewer',
    avatarTone: profile.avatarTone,
    isKids: Boolean(profile.isKids),
    watchLaterIds: sanitizeStringList(profile.watchLaterIds, 50),
    progressMap: sanitizeProgressMap(profile.progressMap),
    updatedAt: serverTimestamp(),
  };
  if (safeAvatarId) {
    mutableFields.avatarId = safeAvatarId;
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudProfile(uid: string, profileId: string): Promise<void> {
  const safeId = sanitizeId(profileId, 'profile');
  const path = `users/${uid}/profiles/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'profiles', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudCustomRow(uid: string, row: CustomHomeRow): Promise<void> {
  const safeId = sanitizeId(row.id, 'row');
  const path = `users/${uid}/customRows/${safeId}`;
  const ref = doc(db, 'users', uid, 'customRows', safeId);

  const mutableFields = {
    title: row.title.trim().slice(0, 50) || 'Custom Shelf',
    filterGenre: row.filterGenre,
    filterType: row.filterType,
    enabled: Boolean(row.enabled),
    order: Math.max(0, Math.min(20, Math.round(row.order))),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudCustomRow(uid: string, rowId: string): Promise<void> {
  const safeId = sanitizeId(rowId, 'row');
  const path = `users/${uid}/customRows/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customRows', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
