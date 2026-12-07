import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  SAMPLE_FACULTY,
  SAMPLE_FEES,
  SAMPLE_GALLERY,
  SAMPLE_NOTICES,
  SAMPLE_PROGRAMS,
  SAMPLE_RESULTS,
  SAMPLE_SETTINGS,
} from '../data/sampleData';
import {
  AcademicRecord,
  CollegeSettings,
  DATE_REGEX,
  FIELD_LIMITS,
  FacultyMember,
  FeeItem,
  GalleryItem,
  Inquiry,
  Notice,
  Program,
} from '../types/college';

const DEMO_PREVIEW_CACHE_KEY = 'agc_demo_preview_state_v1';

interface DemoCacheState {
  settings?: CollegeSettings;
  notices?: Notice[];
  programs?: Program[];
  fees?: FeeItem[];
  faculty?: FacultyMember[];
  gallery?: GalleryItem[];
  results?: AcademicRecord[];
}

function loadDemoCache(): DemoCacheState {
  try {
    const raw = window.localStorage.getItem(DEMO_PREVIEW_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DemoCacheState & { inquiries?: unknown };
    // Scrub any legacy inquiry records previously cached in browser localStorage
    if (Object.prototype.hasOwnProperty.call(parsed, 'inquiries')) {
      delete parsed.inquiries;
      window.localStorage.setItem(DEMO_PREVIEW_CACHE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return {};
  }
}

function saveDemoCache(patch: Partial<DemoCacheState>) {
  try {
    const existing = loadDemoCache();
    window.localStorage.setItem(
      DEMO_PREVIEW_CACHE_KEY,
      JSON.stringify({ ...existing, ...patch })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function clamp(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.slice(0, max);
}

function ensureDate(val: string | undefined): string {
  const trimmed = (val ?? '').trim();
  if (DATE_REGEX.test(trimmed)) return trimmed;
  return new Date().toISOString().slice(0, 10);
}

interface CollegeContextValue {
  settings: CollegeSettings;
  notices: Notice[];
  programs: Program[];
  fees: FeeItem[];
  faculty: FacultyMember[];
  gallery: GalleryItem[];
  results: AcademicRecord[];
  inquiries: Inquiry[];
  loading: boolean;
  settingsReady: boolean;
  settingsUpdatedAt: string | null;
  firestoreConnected: boolean;
  firestoreHasData: boolean;

  // Auth states
  firebaseUser: User | null;
  authReady: boolean;
  isFirebaseAdmin: boolean;
  googleAuthLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  demoToken: string | null;
  demoUsername: string | null;
  isAdminAuthenticated: boolean;
  storageMode: 'firestore' | 'preview-local';

  // Auth actions
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  loginDemoAdmin: (username: string, password: string) => Promise<void>;
  getAdminBearerToken: () => Promise<string | null>;
  seedSampleDataToFirestore: () => Promise<void>;
  refreshSettings: () => Promise<void>;

  // CRUD actions (automatically sync to Firestore if isFirebaseAdmin, or preview cache if demo)
  saveSettings: (patch: Partial<CollegeSettings>) => Promise<void>;
  saveHeroBanner: (payload: {
    heroImageUrl: string;
    heroImagePublicId: string;
  }) => Promise<{ heroImageUrl: string; heroImagePublicId: string; updatedAt: string | null }>;
  upsertNotice: (item: Omit<Notice, 'id'> & { id?: string }) => Promise<void>;
  deleteNotice: (id: string) => Promise<void>;
  upsertProgram: (item: Omit<Program, 'id'> & { id?: string }) => Promise<void>;
  deleteProgram: (id: string) => Promise<void>;
  upsertFee: (item: Omit<FeeItem, 'id'> & { id?: string }) => Promise<void>;
  deleteFee: (id: string) => Promise<void>;
  upsertFaculty: (item: Omit<FacultyMember, 'id'> & { id?: string }) => Promise<void>;
  deleteFaculty: (id: string) => Promise<void>;
  upsertGalleryItem: (item: Omit<GalleryItem, 'id'> & { id?: string }) => Promise<void>;
  deleteGalleryItem: (id: string) => Promise<void>;
  upsertResult: (item: Omit<AcademicRecord, 'id'> & { id?: string }) => Promise<void>;
  deleteResult: (id: string) => Promise<void>;

  // Inquiries (always sourced from central Cloud Firestore, never browser localStorage)
  inquiriesLoading: boolean;
  inquiriesError: string | null;
  refreshInquiries: () => Promise<void>;
  submitInquiry: (
    payload: Omit<Inquiry, 'id' | 'status' | 'createdAtIso'> & {
      website?: string;
      formStartedAt?: number;
    }
  ) => Promise<{ id: string; createdAtIso: string }>;
  toggleInquiryStatus: (id: string, nextStatus: 'read' | 'unread') => Promise<void>;
  deleteInquiry: (id: string) => Promise<void>;
}

const CollegeContext = createContext<CollegeContextValue | null>(null);

export const CollegeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initialCache = useMemo(() => loadDemoCache(), []);

  const [settings, setSettings] = useState<CollegeSettings>(SAMPLE_SETTINGS);
  const [notices, setNotices] = useState<Notice[]>(
    initialCache.notices || SAMPLE_NOTICES
  );
  const [programs, setPrograms] = useState<Program[]>(
    initialCache.programs || SAMPLE_PROGRAMS
  );
  const [fees, setFees] = useState<FeeItem[]>(initialCache.fees || SAMPLE_FEES);
  const [faculty, setFaculty] = useState<FacultyMember[]>(
    initialCache.faculty || SAMPLE_FACULTY
  );
  const [gallery, setGallery] = useState<GalleryItem[]>(
    initialCache.gallery || SAMPLE_GALLERY
  );
  const [results, setResults] = useState<AcademicRecord[]>(
    initialCache.results || SAMPLE_RESULTS
  );
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiriesError, setInquiriesError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [settingsReady, setSettingsReady] = useState(false);
  const [settingsUpdatedAt, setSettingsUpdatedAt] = useState<string | null>(null);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [firestoreHasData, setFirestoreHasData] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Demo bearer token held strictly in memory (never localStorage)
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [demoUsername, setDemoUsername] = useState<string | null>(null);

  const hasAutoSeededRef = useRef(false);
  const googleSignInInFlightRef = useRef<Promise<void> | null>(null);
  const settingsRef = useRef<CollegeSettings>(settings);
  settingsRef.current = settings;

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const normalizeSettingsFromFirestore = useCallback(
    (data: Record<string, unknown>): { next: CollegeSettings; updatedIso: string | null } => {
      const partial = data as Partial<CollegeSettings> & { updatedAt?: unknown };
      let updatedIso: string | null = null;
      if (partial.updatedAt instanceof Timestamp) {
        updatedIso = partial.updatedAt.toDate().toISOString();
      } else if (typeof partial.updatedAt === 'string' && partial.updatedAt) {
        updatedIso = partial.updatedAt;
      }

      const next: CollegeSettings = {
        ...SAMPLE_SETTINGS,
        ...partial,
        heroImageUrl:
          typeof partial.heroImageUrl === 'string' ? partial.heroImageUrl.trim() : '',
        heroImagePublicId:
          typeof partial.heroImagePublicId === 'string'
            ? partial.heroImagePublicId.trim()
            : '',
        facilities: Array.isArray(partial.facilities)
          ? partial.facilities
          : SAMPLE_SETTINGS.facilities,
        admissionSteps: Array.isArray(partial.admissionSteps)
          ? partial.admissionSteps
          : SAMPLE_SETTINGS.admissionSteps,
        requiredDocuments: Array.isArray(partial.requiredDocuments)
          ? partial.requiredDocuments
          : SAMPLE_SETTINGS.requiredDocuments,
      };
      return { next, updatedIso };
    },
    []
  );

  const fetchSettingsViaRestFallback = useCallback(async (): Promise<boolean> => {
    if (!FIREBASE_PROJECT_ID) return false;
    try {
      const restUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        FIREBASE_PROJECT_ID
      )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/settings/college`;
      const res = await fetch(restUrl, { cache: 'no-store' });
      if (!res.ok) return false;
      const docJson = (await res.json()) as {
        fields?: Record<string, {
          stringValue?: string;
          timestampValue?: string;
          arrayValue?: {
            values?: Array<{
              stringValue?: string;
              mapValue?: { fields?: Record<string, { stringValue?: string }> };
            }>;
          };
        }>;
        updateTime?: string;
      };
      if (!docJson.fields) return false;

      const parsed: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(docJson.fields)) {
        if (typeof v.stringValue === 'string') {
          parsed[k] = v.stringValue;
        } else if (typeof v.timestampValue === 'string') {
          parsed[k] = v.timestampValue;
        } else if (v.arrayValue && Array.isArray(v.arrayValue.values)) {
          if (k === 'facilities') {
            parsed[k] = v.arrayValue.values
              .map((entry) => ({
                title: entry.mapValue?.fields?.title?.stringValue || 'Facility',
                description: entry.mapValue?.fields?.description?.stringValue || '',
              }))
              .filter((f) => Boolean(f.title));
          } else {
            parsed[k] = v.arrayValue.values
              .map((entry) => entry.stringValue || '')
              .filter(Boolean);
          }
        }
      }
      if (!parsed.updatedAt && docJson.updateTime) {
        parsed.updatedAt = docJson.updateTime;
      }

      const { next, updatedIso } = normalizeSettingsFromFirestore(parsed);
      settingsRef.current = next;
      setSettings(next);
      setSettingsUpdatedAt(updatedIso);
      setFirestoreHasData(true);
      setFirestoreConnected(true);
      setSettingsReady(true);
      setLoading(false);
      return true;
    } catch {
      return false;
    }
  }, [normalizeSettingsFromFirestore]);

  const refreshSettings = useCallback(async () => {
    try {
      const snap = await getDocFromServer(doc(db, 'settings', 'college'));
      if (snap.exists()) {
        const { next, updatedIso } = normalizeSettingsFromFirestore(
          snap.data() as Record<string, unknown>
        );
        settingsRef.current = next;
        setSettings(next);
        setSettingsUpdatedAt(updatedIso);
        setFirestoreHasData(true);
      }
      setFirestoreConnected(true);
      setSettingsReady(true);
      setLoading(false);
    } catch {
      const recovered = await fetchSettingsViaRestFallback();
      if (!recovered) {
        setSettingsReady(true);
        setLoading(false);
      }
    }
  }, [fetchSettingsViaRestFallback, normalizeSettingsFromFirestore]);

  // Startup connection test
  useEffect(() => {
    testConnection().then((ok) => {
      if (ok) setFirestoreConnected(true);
    });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.emailVerified) {
        if (user.email === BOOTSTRAP_ADMIN_EMAIL) {
          setIsFirebaseAdmin(true);
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', user.uid));
            setIsFirebaseAdmin(adminDoc.exists());
          } catch {
            setIsFirebaseAdmin(false);
          }
        }
      } else {
        setIsFirebaseAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Public Firestore listeners (single source of truth; remains active across login/logout)
  useEffect(() => {
    let active = true;
    let settled = false;
    const markSettled = () => {
      if (!settled && active) {
        settled = true;
        setSettingsReady(true);
        setLoading(false);
      }
    };

    // Fallback fetch only if real-time onSnapshot takes longer than 2.5s on restricted/incognito networks
    const fallbackTimer = window.setTimeout(() => {
      if (!settled && active) {
        void fetchSettingsViaRestFallback().then((ok) => {
          if (ok) markSettled();
        });
      }
    }, 2500);

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'college'),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          const { next, updatedIso } = normalizeSettingsFromFirestore(
            snap.data() as Record<string, unknown>
          );
          settingsRef.current = next;
          setSettings(next);
          setSettingsUpdatedAt(updatedIso);
          setFirestoreHasData(true);
          setFirestoreConnected(true);
          markSettled();
        } else if (!snap.metadata.fromCache) {
          // Only mark resolved with default settings when confirmed absent by Firestore server
          markSettled();
        }
      },
      (err) => {
        if (!active) return;
        console.error('Firestore settings/college snapshot error:', err);
        void fetchSettingsViaRestFallback().finally(() => {
          markSettled();
        });
      }
    );

    const unsubNotices = onSnapshot(
      query(collection(db, 'notices'), orderBy('date', 'desc')),
      (snap) => {
        if (!snap.empty) {
          setNotices(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Notice, 'id'>),
            }))
          );
        }
      },
      (err) => {
        if (err.code === 'unavailable') return;
        handleFirestoreError(err, OperationType.LIST, 'notices');
      }
    );

    const unsubPrograms = onSnapshot(
      query(collection(db, 'programs'), orderBy('order', 'asc')),
      (snap) => {
        if (!snap.empty) {
          setPrograms(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Program, 'id'>),
            }))
          );
        }
      },
      (err) => {
        if (err.code === 'unavailable') return;
        handleFirestoreError(err, OperationType.LIST, 'programs');
      }
    );

    const unsubFees = onSnapshot(
      query(collection(db, 'fees'), orderBy('order', 'asc')),
      (snap) => {
        if (!snap.empty) {
          setFees(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FeeItem, 'id'>),
            }))
          );
        }
      },
      (err) => {
        if (err.code === 'unavailable') return;
        handleFirestoreError(err, OperationType.LIST, 'fees');
      }
    );

    const unsubFaculty = onSnapshot(
      query(collection(db, 'faculty'), orderBy('order', 'asc')),
      (snap) => {
        if (!snap.empty) {
          setFaculty(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FacultyMember, 'id'>),
            }))
          );
        }
      },
      (err) => {
        if (err.code === 'unavailable') return;
        handleFirestoreError(err, OperationType.LIST, 'faculty');
      }
    );

    const unsubGallery = onSnapshot(
      query(collection(db, 'gallery'), orderBy('createdAt', 'desc')),
      (snap) => {
        if (!snap.empty) {
          setGallery(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<GalleryItem, 'id'>),
            }))
          );
        }
      },
      (err) => {
        if (err.code === 'unavailable') return;
        handleFirestoreError(err, OperationType.LIST, 'gallery');
      }
    );

    const unsubResults = onSnapshot(
      query(collection(db, 'results'), orderBy('publishedDate', 'desc')),
      (snap) => {
        if (!snap.empty) {
          setResults(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<AcademicRecord, 'id'>),
            }))
          );
        }
      },
      (err) => {
        if (err.code === 'unavailable') return;
        handleFirestoreError(err, OperationType.LIST, 'results');
      }
    );

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
      unsubSettings();
      unsubNotices();
      unsubPrograms();
      unsubFees();
      unsubFaculty();
      unsubGallery();
      unsubResults();
    };
  }, [fetchSettingsViaRestFallback, normalizeSettingsFromFirestore]);

  const fetchInquiriesViaApi = useCallback(async (): Promise<Inquiry[]> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Google Admin sign-in is required to load inquiries.');
    }
    const idToken = await currentUser.getIdToken();
    const res = await fetch('/api/inquiries', {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    const data = (await res.json().catch(() => ({}))) as {
      inquiries?: Inquiry[];
      error?: string;
    };
    if (!res.ok || !Array.isArray(data.inquiries)) {
      throw new Error(data.error || 'Failed to fetch inquiries from Cloud Firestore.');
    }
    return data.inquiries;
  }, []);

  const refreshInquiries = useCallback(async () => {
    if (!isFirebaseAdmin) {
      setInquiries([]);
      setInquiriesLoading(false);
      setInquiriesError(null);
      return;
    }
    setInquiriesLoading(true);
    setInquiriesError(null);
    try {
      const list = await fetchInquiriesViaApi();
      setInquiries(list);
    } catch (apiErr) {
      try {
        const snap = await getDocs(
          query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(200))
        );
        const list: Inquiry[] = snap.docs.map((d) => {
          const data = d.data() as {
            type: 'admission' | 'contact';
            studentName: string;
            fatherName?: string;
            phone: string;
            email?: string;
            program?: string;
            previousMarks?: string;
            message?: string;
            status: 'unread' | 'read';
            createdAt?: Timestamp;
          };
          return {
            id: d.id,
            type: data.type,
            studentName: data.studentName,
            fatherName: data.fatherName || '',
            phone: data.phone,
            email: data.email || '',
            program: data.program || '',
            previousMarks: data.previousMarks || '',
            message: data.message || '',
            status: data.status,
            createdAtIso: data.createdAt
              ? data.createdAt.toDate().toISOString()
              : new Date().toISOString(),
          };
        });
        setInquiries(list);
      } catch {
        setInquiriesError(
          apiErr instanceof Error
            ? apiErr.message
            : 'Unable to load inquiries from Cloud Firestore.'
        );
      }
    } finally {
      setInquiriesLoading(false);
    }
  }, [fetchInquiriesViaApi, isFirebaseAdmin]);

  // Protected inquiries listener — ONLY attaches when Firebase Admin is verified
  useEffect(() => {
    if (!authReady) return;
    if (!isFirebaseAdmin) {
      setInquiries([]);
      setInquiriesLoading(false);
      setInquiriesError(null);
      return;
    }

    let active = true;
    let snapshotDelivered = false;
    setInquiriesLoading(true);
    setInquiriesError(null);

    const fallbackTimer = window.setTimeout(() => {
      if (!active || snapshotDelivered) return;
      void fetchInquiriesViaApi()
        .then((list) => {
          if (!active || snapshotDelivered) return;
          setInquiries(list);
          setInquiriesLoading(false);
          setInquiriesError(null);
        })
        .catch(() => {
          // Allow snapshot listener to continue connecting or surface error below
        });
    }, 2500);

    const unsubInquiries = onSnapshot(
      query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        if (!active) return;
        snapshotDelivered = true;
        window.clearTimeout(fallbackTimer);
        const list: Inquiry[] = snap.docs.map((d) => {
          const data = d.data() as {
            type: 'admission' | 'contact';
            studentName: string;
            fatherName?: string;
            phone: string;
            email?: string;
            program?: string;
            previousMarks?: string;
            message?: string;
            status: 'unread' | 'read';
            createdAt?: Timestamp;
          };
          return {
            id: d.id,
            type: data.type,
            studentName: data.studentName,
            fatherName: data.fatherName || '',
            phone: data.phone,
            email: data.email || '',
            program: data.program || '',
            previousMarks: data.previousMarks || '',
            message: data.message || '',
            status: data.status,
            createdAtIso: data.createdAt
              ? data.createdAt.toDate().toISOString()
              : new Date().toISOString(),
          };
        });
        setInquiries(list);
        setInquiriesLoading(false);
        setInquiriesError(null);
      },
      (err) => {
        if (!active) return;
        window.clearTimeout(fallbackTimer);
        if (err.code === 'unavailable') {
          void fetchInquiriesViaApi()
            .then((list) => {
              if (!active) return;
              setInquiries(list);
              setInquiriesLoading(false);
              setInquiriesError(null);
            })
            .catch((apiErr) => {
              if (!active) return;
              setInquiriesLoading(false);
              setInquiriesError(
                apiErr instanceof Error
                  ? apiErr.message
                  : 'Unable to load inquiries right now. Click Refresh to try again.'
              );
            });
          return;
        }
        setInquiriesLoading(false);
        setInquiriesError('Permission denied while loading inquiries. Please sign in with the authorized Google admin account.');
        handleFirestoreError(err, OperationType.LIST, 'inquiries');
      }
    );

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
      unsubInquiries();
    };
  }, [authReady, fetchInquiriesViaApi, isFirebaseAdmin]);

  const seedSampleDataToFirestore = useCallback(async () => {
    if (!isFirebaseAdmin) return;
    try {
      // Preserve any existing uploaded hero banner when resetting sample data
      let preservedHeroUrl = '';
      let preservedHeroPublicId = '';
      const existingSettings = await getDoc(doc(db, 'settings', 'college'));
      if (existingSettings.exists()) {
        const existingData = existingSettings.data() as Partial<CollegeSettings>;
        preservedHeroUrl = typeof existingData.heroImageUrl === 'string' ? existingData.heroImageUrl : '';
        preservedHeroPublicId =
          typeof existingData.heroImagePublicId === 'string' ? existingData.heroImagePublicId : '';
      }

      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'settings', 'college'), {
        ...SAMPLE_SETTINGS,
        heroImageUrl: preservedHeroUrl,
        heroImagePublicId: preservedHeroPublicId,
        updatedAt: now,
      });

      SAMPLE_NOTICES.forEach((n) => {
        const { id, ...rest } = n;
        batch.set(doc(db, 'notices', id), {
          ...rest,
          createdAt: now,
          updatedAt: now,
        });
      });

      SAMPLE_PROGRAMS.forEach((p) => {
        const { id, ...rest } = p;
        batch.set(doc(db, 'programs', id), {
          ...rest,
          createdAt: now,
          updatedAt: now,
        });
      });

      SAMPLE_FEES.forEach((f) => {
        const { id, ...rest } = f;
        batch.set(doc(db, 'fees', id), {
          ...rest,
          createdAt: now,
          updatedAt: now,
        });
      });

      SAMPLE_FACULTY.forEach((m) => {
        const { id, ...rest } = m;
        batch.set(doc(db, 'faculty', id), {
          ...rest,
          createdAt: now,
          updatedAt: now,
        });
      });

      SAMPLE_GALLERY.forEach((g) => {
        const { id, ...rest } = g;
        batch.set(doc(db, 'gallery', id), {
          ...rest,
          createdAt: now,
          updatedAt: now,
        });
      });

      SAMPLE_RESULTS.forEach((r) => {
        const { id, ...rest } = r;
        batch.set(doc(db, 'results', id), {
          ...rest,
          createdAt: now,
          updatedAt: now,
        });
      });

      await batch.commit();
      setFirestoreHasData(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
    }
  }, [isFirebaseAdmin]);

  // Auto-seed Firestore once when verified Firebase Admin logs in and settings/college is absent
  useEffect(() => {
    if (!authReady || !isFirebaseAdmin || hasAutoSeededRef.current) return;
    hasAutoSeededRef.current = true;
    getDoc(doc(db, 'settings', 'college'))
      .then((snap) => {
        if (!snap.exists()) {
          return seedSampleDataToFirestore();
        }
        return undefined;
      })
      .catch(() => {
        // Handled by listener
      });
  }, [authReady, isFirebaseAdmin, seedSampleDataToFirestore]);

  const signInWithGoogle = useCallback(async () => {
    if (googleSignInInFlightRef.current) {
      return googleSignInInFlightRef.current;
    }

    setAuthError(null);
    setGoogleAuthLoading(true);

    const pending = signInWithPopup(auth, googleProvider)
      .then(() => {
        setAuthError(null);
      })
      .catch((err: unknown) => {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code || '')
            : '';

        if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') {
          return;
        }

        if (code === 'auth/popup-blocked') {
          setAuthError(
            'Your browser blocked the Google Sign-In pop-up. Please allow pop-ups for this site and try again, or open this app in a new browser tab.'
          );
          return;
        }

        if (code === 'auth/network-request-failed') {
          setAuthError(
            'Network error during Google Sign-In. Please check your internet connection and try again.'
          );
          return;
        }

        if (code === 'auth/unauthorized-domain') {
          setAuthError(
            'This domain is not authorized for Google Sign-In in Firebase Authentication settings.'
          );
          return;
        }

        setAuthError(
          err instanceof Error
            ? err.message
            : 'Google Sign-In could not be completed. Please try again.'
        );
      })
      .finally(() => {
        googleSignInInFlightRef.current = null;
        setGoogleAuthLoading(false);
      });

    googleSignInInFlightRef.current = pending;
    return pending;
  }, []);

  const loginDemoAdmin = useCallback(async (username: string, password: string) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = (await res.json()) as { token?: string; username?: string; error?: string };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Login failed.');
    }
    setAuthError(null);
    setDemoToken(data.token);
    setDemoUsername(data.username || username);
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    setDemoToken(null);
    setDemoUsername(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, []);

  const getAdminBearerToken = useCallback(async (): Promise<string | null> => {
    if (auth.currentUser) {
      return auth.currentUser.getIdToken();
    }
    return demoToken;
  }, [demoToken]);

  const sanitizeFullSettings = useCallback((next: CollegeSettings): CollegeSettings => {
    return {
      collegeName: clamp(next.collegeName, FIELD_LIMITS.collegeName, 'AbaidUllah Group of Colleges'),
      tagline: clamp(next.tagline, FIELD_LIMITS.tagline, SAMPLE_SETTINGS.tagline),
      phone: clamp(next.phone, FIELD_LIMITS.phone, '+92 302 7246428'),
      whatsappNumber: clamp(next.whatsappNumber, FIELD_LIMITS.phone, '923027246428'),
      email: clamp(next.email, FIELD_LIMITS.email, 'aechaveli@gmail.com'),
      address: clamp(next.address, FIELD_LIMITS.address, SAMPLE_SETTINGS.address),
      workingHours: clamp(next.workingHours, FIELD_LIMITS.workingHours, SAMPLE_SETTINGS.workingHours),
      mapEmbedUrl: clamp(next.mapEmbedUrl, FIELD_LIMITS.url),
      mapLinkUrl: clamp(next.mapLinkUrl, FIELD_LIMITS.url),
      facebookUrl: clamp(next.facebookUrl, FIELD_LIMITS.socialUrl),
      instagramUrl: clamp(next.instagramUrl, FIELD_LIMITS.socialUrl),
      youtubeUrl: clamp(next.youtubeUrl, FIELD_LIMITS.socialUrl),
      statsStudents: clamp(next.statsStudents, FIELD_LIMITS.stat, '1,200+'),
      statsTeachers: clamp(next.statsTeachers, FIELD_LIMITS.stat, '45+'),
      statsPrograms: clamp(next.statsPrograms, FIELD_LIMITS.stat, '5'),
      statsYears: clamp(next.statsYears, FIELD_LIMITS.stat, '15+'),
      aboutIntro: clamp(next.aboutIntro, FIELD_LIMITS.aboutIntro, SAMPLE_SETTINGS.aboutIntro),
      mission: clamp(next.mission, FIELD_LIMITS.missionVision, SAMPLE_SETTINGS.mission),
      vision: clamp(next.vision, FIELD_LIMITS.missionVision, SAMPLE_SETTINGS.vision),
      facilities: (next.facilities || SAMPLE_SETTINGS.facilities).slice(0, 10).map((f) => ({
        title: clamp(f.title, 120, 'Facility'),
        description: clamp(f.description, 400, ''),
      })),
      principalName: clamp(next.principalName, FIELD_LIMITS.inquiryName, SAMPLE_SETTINGS.principalName),
      principalTitle: clamp(next.principalTitle, FIELD_LIMITS.inquiryName, SAMPLE_SETTINGS.principalTitle),
      principalPhotoUrl: clamp(next.principalPhotoUrl, FIELD_LIMITS.url),
      principalMessage: clamp(next.principalMessage, FIELD_LIMITS.principalMessage, SAMPLE_SETTINGS.principalMessage),
      heroImageUrl: clamp(next.heroImageUrl, FIELD_LIMITS.url),
      heroImagePublicId: clamp(next.heroImagePublicId, 300),
      admissionSteps: (next.admissionSteps || SAMPLE_SETTINGS.admissionSteps)
        .slice(0, 10)
        .map((s) => clamp(s, 300))
        .filter(Boolean),
      requiredDocuments: (next.requiredDocuments || SAMPLE_SETTINGS.requiredDocuments)
        .slice(0, 15)
        .map((d) => clamp(d, 300))
        .filter(Boolean),
    };
  }, []);

  const saveSettings = useCallback(
    async (patch: Partial<CollegeSettings>) => {
      const merged: CollegeSettings = {
        ...settingsRef.current,
        ...patch,
      };
      const sanitized = sanitizeFullSettings(merged);

      if (isFirebaseAdmin) {
        const settingsDocRef = doc(db, 'settings', 'college');
        try {
          const existingSnap = await getDocFromServer(settingsDocRef);
          if (existingSnap.exists()) {
            // Only update the fields explicitly provided in `patch` so unrelated fields
            // such as heroImageUrl / heroImagePublicId can never be accidentally overwritten.
            const updatePayload: Record<string, unknown> = {
              updatedAt: serverTimestamp(),
            };
            const sanitizedRecord = sanitized as unknown as Record<string, unknown>;
            for (const key of Object.keys(patch)) {
              if (key in sanitizedRecord) {
                updatePayload[key] = sanitizedRecord[key];
              }
            }
            await updateDoc(settingsDocRef, updatePayload);
          } else {
            await setDoc(settingsDocRef, {
              ...sanitized,
              updatedAt: serverTimestamp(),
            });
          }
          settingsRef.current = sanitized;
          setSettings(sanitized);
          setFirestoreHasData(true);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'settings/college');
        }
      } else {
        settingsRef.current = sanitized;
        setSettings(sanitized);
        saveDemoCache({ settings: sanitized });
      }
    },
    [isFirebaseAdmin, sanitizeFullSettings]
  );

  const saveHeroBanner = useCallback(
    async (payload: { heroImageUrl: string; heroImagePublicId: string }) => {
      if (!isFirebaseAdmin || !auth.currentUser?.emailVerified) {
        throw new Error(
          `Only verified Firebase administrators (${BOOTSTRAP_ADMIN_EMAIL}) can publish the homepage hero banner.`
        );
      }

      const cleanUrl = clamp(payload.heroImageUrl, FIELD_LIMITS.url);
      const cleanPublicId = clamp(payload.heroImagePublicId, 300);
      const settingsDocRef = doc(db, 'settings', 'college');

      try {
        const existingSnap = await getDocFromServer(settingsDocRef);
        if (existingSnap.exists()) {
          await updateDoc(settingsDocRef, {
            heroImageUrl: cleanUrl,
            heroImagePublicId: cleanPublicId,
            updatedAt: serverTimestamp(),
          });
        } else {
          const fullDoc = sanitizeFullSettings({
            ...settingsRef.current,
            heroImageUrl: cleanUrl,
            heroImagePublicId: cleanPublicId,
          });
          await setDoc(settingsDocRef, {
            ...fullDoc,
            updatedAt: serverTimestamp(),
          });
        }

        // Confirm the saved values directly from the Firestore server before reporting success
        const verifiedSnap = await getDocFromServer(settingsDocRef);
        if (!verifiedSnap.exists()) {
          throw new Error('Firestore confirmation failed: settings/college document not found after save.');
        }
        const verifiedData = verifiedSnap.data() as Record<string, unknown>;
        const confirmedUrl =
          typeof verifiedData.heroImageUrl === 'string' ? verifiedData.heroImageUrl.trim() : '';
        const confirmedPublicId =
          typeof verifiedData.heroImagePublicId === 'string'
            ? verifiedData.heroImagePublicId.trim()
            : '';

        if (confirmedUrl !== cleanUrl || confirmedPublicId !== cleanPublicId) {
          throw new Error('Firestore confirmation mismatch: saved hero image URL did not match uploaded image.');
        }

        const { next, updatedIso } = normalizeSettingsFromFirestore(verifiedData);
        settingsRef.current = next;
        setSettings(next);
        setSettingsUpdatedAt(updatedIso);
        setFirestoreHasData(true);
        setSettingsReady(true);

        return {
          heroImageUrl: confirmedUrl,
          heroImagePublicId: confirmedPublicId,
          updatedAt: updatedIso,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'settings/college');
      }
    },
    [isFirebaseAdmin, normalizeSettingsFromFirestore, sanitizeFullSettings]
  );

  const upsertNotice = useCallback(
    async (item: Omit<Notice, 'id'> & { id?: string }) => {
      const payload = {
        title: clamp(item.title, FIELD_LIMITS.noticeTitle, 'Notice'),
        date: ensureDate(item.date),
        category: item.category,
        summary: clamp(item.summary, FIELD_LIMITS.noticeSummary, item.title),
        content: clamp(item.content, FIELD_LIMITS.noticeContent, item.summary),
        isPinned: Boolean(item.isPinned),
      };
      if (isFirebaseAdmin) {
        const id = item.id || doc(collection(db, 'notices')).id;
        const path = `notices/${id}`;
        try {
          const existingSnap = item.id ? await getDoc(doc(db, 'notices', id)) : null;
          if (existingSnap && existingSnap.exists()) {
            await updateDoc(doc(db, 'notices', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'notices', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      } else {
        const id = item.id || `notice-${Date.now()}`;
        const nextList = [
          { id, ...payload },
          ...notices.filter((n) => n.id !== id),
        ].sort((a, b) => b.date.localeCompare(a.date));
        setNotices(nextList);
        saveDemoCache({ notices: nextList });
      }
    },
    [isFirebaseAdmin, notices]
  );

  const deleteNotice = useCallback(
    async (id: string) => {
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'notices', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `notices/${id}`);
        }
      } else {
        const nextList = notices.filter((n) => n.id !== id);
        setNotices(nextList);
        saveDemoCache({ notices: nextList });
      }
    },
    [isFirebaseAdmin, notices]
  );

  const upsertProgram = useCallback(
    async (item: Omit<Program, 'id'> & { id?: string }) => {
      const payload = {
        title: clamp(item.title, FIELD_LIMITS.programTitle, 'Program'),
        code: clamp(item.code, 30, 'PROG'),
        duration: clamp(item.duration, 60, '2 Years'),
        eligibility: clamp(item.eligibility, 200, 'Matriculation'),
        description: clamp(item.description, FIELD_LIMITS.programDescription, ''),
        order: Number(item.order) || 1,
      };
      if (isFirebaseAdmin) {
        const id = item.id || doc(collection(db, 'programs')).id;
        try {
          const existingSnap = item.id ? await getDoc(doc(db, 'programs', id)) : null;
          if (existingSnap && existingSnap.exists()) {
            await updateDoc(doc(db, 'programs', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'programs', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `programs/${id}`);
        }
      } else {
        const id = item.id || `prog-${Date.now()}`;
        const nextList = [
          ...programs.filter((p) => p.id !== id),
          { id, ...payload },
        ].sort((a, b) => a.order - b.order);
        setPrograms(nextList);
        saveDemoCache({ programs: nextList });
      }
    },
    [isFirebaseAdmin, programs]
  );

  const deleteProgram = useCallback(
    async (id: string) => {
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'programs', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `programs/${id}`);
        }
      } else {
        const nextList = programs.filter((p) => p.id !== id);
        setPrograms(nextList);
        saveDemoCache({ programs: nextList });
      }
    },
    [isFirebaseAdmin, programs]
  );

  const upsertFee = useCallback(
    async (item: Omit<FeeItem, 'id'> & { id?: string }) => {
      const payload = {
        programTitle: clamp(item.programTitle, FIELD_LIMITS.programTitle, 'Program'),
        admissionFee: clamp(item.admissionFee, FIELD_LIMITS.feeField, 'TBD'),
        tuitionFeePerMonth: clamp(item.tuitionFeePerMonth, FIELD_LIMITS.feeField, 'TBD'),
        annualCharges: clamp(item.annualCharges, FIELD_LIMITS.feeField, 'TBD'),
        notes: clamp(item.notes, FIELD_LIMITS.notes),
        order: Number(item.order) || 1,
      };
      if (isFirebaseAdmin) {
        const id = item.id || doc(collection(db, 'fees')).id;
        try {
          const existingSnap = item.id ? await getDoc(doc(db, 'fees', id)) : null;
          if (existingSnap && existingSnap.exists()) {
            await updateDoc(doc(db, 'fees', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'fees', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `fees/${id}`);
        }
      } else {
        const id = item.id || `fee-${Date.now()}`;
        const nextList = [
          ...fees.filter((f) => f.id !== id),
          { id, ...payload },
        ].sort((a, b) => a.order - b.order);
        setFees(nextList);
        saveDemoCache({ fees: nextList });
      }
    },
    [isFirebaseAdmin, fees]
  );

  const deleteFee = useCallback(
    async (id: string) => {
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'fees', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `fees/${id}`);
        }
      } else {
        const nextList = fees.filter((f) => f.id !== id);
        setFees(nextList);
        saveDemoCache({ fees: nextList });
      }
    },
    [isFirebaseAdmin, fees]
  );

  const upsertFaculty = useCallback(
    async (item: Omit<FacultyMember, 'id'> & { id?: string }) => {
      const payload = {
        name: clamp(item.name, FIELD_LIMITS.inquiryName, 'Sample Faculty Name'),
        subject: clamp(item.subject, FIELD_LIMITS.programTitle, 'Subject'),
        qualification: clamp(item.qualification, 150, 'M.Phil'),
        department: clamp(item.department, 100, 'Department'),
        photoUrl: clamp(item.photoUrl, FIELD_LIMITS.url),
        photoPublicId: clamp(item.photoPublicId, 300),
        order: Number(item.order) || 1,
      };
      if (isFirebaseAdmin) {
        const id = item.id || doc(collection(db, 'faculty')).id;
        try {
          const existingSnap = item.id ? await getDoc(doc(db, 'faculty', id)) : null;
          if (existingSnap && existingSnap.exists()) {
            await updateDoc(doc(db, 'faculty', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'faculty', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `faculty/${id}`);
        }
      } else {
        const id = item.id || `fac-${Date.now()}`;
        const nextList = [
          ...faculty.filter((f) => f.id !== id),
          { id, ...payload },
        ].sort((a, b) => a.order - b.order);
        setFaculty(nextList);
        saveDemoCache({ faculty: nextList });
      }
    },
    [isFirebaseAdmin, faculty]
  );

  const deleteFaculty = useCallback(
    async (id: string) => {
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'faculty', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `faculty/${id}`);
        }
      } else {
        const nextList = faculty.filter((f) => f.id !== id);
        setFaculty(nextList);
        saveDemoCache({ faculty: nextList });
      }
    },
    [isFirebaseAdmin, faculty]
  );

  const upsertGalleryItem = useCallback(
    async (item: Omit<GalleryItem, 'id'> & { id?: string }) => {
      const payload = {
        title: clamp(item.title, 150, 'Campus Photo'),
        category: clamp(item.category, 60, 'Campus'),
        imageUrl: clamp(item.imageUrl, FIELD_LIMITS.url),
        imagePublicId: clamp(item.imagePublicId, 300),
        caption: clamp(item.caption, 400),
        resolution: clamp(item.resolution, 20),
      };
      if (isFirebaseAdmin) {
        const id = item.id || doc(collection(db, 'gallery')).id;
        try {
          const existingSnap = item.id ? await getDoc(doc(db, 'gallery', id)) : null;
          if (existingSnap && existingSnap.exists()) {
            await updateDoc(doc(db, 'gallery', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'gallery', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `gallery/${id}`);
        }
      } else {
        const id = item.id || `gal-${Date.now()}`;
        const nextList = [{ id, ...payload }, ...gallery.filter((g) => g.id !== id)];
        setGallery(nextList);
        saveDemoCache({ gallery: nextList });
      }
    },
    [isFirebaseAdmin, gallery]
  );

  const deleteGalleryItem = useCallback(
    async (id: string) => {
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'gallery', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `gallery/${id}`);
        }
      } else {
        const nextList = gallery.filter((g) => g.id !== id);
        setGallery(nextList);
        saveDemoCache({ gallery: nextList });
      }
    },
    [isFirebaseAdmin, gallery]
  );

  const upsertResult = useCallback(
    async (item: Omit<AcademicRecord, 'id'> & { id?: string }) => {
      const payload = {
        title: clamp(item.title, 180, 'Academic Record'),
        type: item.type,
        className: clamp(item.className, 80, 'Intermediate'),
        year: clamp(item.year, 20, '2026'),
        publishedDate: ensureDate(item.publishedDate),
        summary: clamp(item.summary, 500, 'Summary'),
        details: clamp(item.details, 4000),
        fileUrl: clamp(item.fileUrl, FIELD_LIMITS.url),
      };
      if (isFirebaseAdmin) {
        const id = item.id || doc(collection(db, 'results')).id;
        try {
          const existingSnap = item.id ? await getDoc(doc(db, 'results', id)) : null;
          if (existingSnap && existingSnap.exists()) {
            await updateDoc(doc(db, 'results', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'results', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `results/${id}`);
        }
      } else {
        const id = item.id || `res-${Date.now()}`;
        const nextList = [
          { id, ...payload },
          ...results.filter((r) => r.id !== id),
        ].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
        setResults(nextList);
        saveDemoCache({ results: nextList });
      }
    },
    [isFirebaseAdmin, results]
  );

  const deleteResult = useCallback(
    async (id: string) => {
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'results', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `results/${id}`);
        }
      } else {
        const nextList = results.filter((r) => r.id !== id);
        setResults(nextList);
        saveDemoCache({ results: nextList });
      }
    },
    [isFirebaseAdmin, results]
  );

  // Public Inquiry submission (writes straight to Firestore!)
  const submitInquiry = useCallback(
    async (
      payload: Omit<Inquiry, 'id' | 'status' | 'createdAtIso'> & {
        website?: string;
        formStartedAt?: number;
      }
    ) => {
      const requestBody = {
        type: payload.type,
        studentName: clamp(payload.studentName, FIELD_LIMITS.inquiryName),
        fatherName: clamp(payload.fatherName, FIELD_LIMITS.inquiryName),
        phone: clamp(payload.phone, FIELD_LIMITS.phone),
        email: clamp(payload.email, FIELD_LIMITS.email),
        program: clamp(payload.program, FIELD_LIMITS.programTitle),
        previousMarks: clamp(payload.previousMarks, 60),
        message: clamp(payload.message, FIELD_LIMITS.inquiryMessage),
        website: typeof payload.website === 'string' ? payload.website : '',
        formStartedAt:
          typeof payload.formStartedAt === 'number' ? payload.formStartedAt : undefined,
      };

      let res: Response;
      try {
        res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });
      } catch {
        throw new Error(
          'Could not connect to the server. Please check your internet connection and try again, or send your details via WhatsApp.'
        );
      }

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        createdAtIso?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.id) {
        throw new Error(
          data.error ||
            'Could not submit your inquiry right now. Please try again or send your details via WhatsApp.'
        );
      }

      if (isFirebaseAdmin) {
        void refreshInquiries();
      }

      return {
        id: data.id,
        createdAtIso: data.createdAtIso || new Date().toISOString(),
      };
    },
    [isFirebaseAdmin, refreshInquiries]
  );

  const toggleInquiryStatus = useCallback(
    async (id: string, nextStatus: 'read' | 'unread') => {
      if (!isFirebaseAdmin || !auth.currentUser) {
        throw new Error(
          `Google Admin sign-in (${BOOTSTRAP_ADMIN_EMAIL}) is required to update inquiries.`
        );
      }

      try {
        const idToken = await auth.currentUser.getIdToken();
        const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || 'Could not update inquiry status.');
        }
        setInquiries((prev) =>
          prev.map((inq) => (inq.id === id ? { ...inq, status: nextStatus } : inq))
        );
      } catch {
        try {
          await updateDoc(doc(db, 'inquiries', id), { status: nextStatus });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `inquiries/${id}`);
        }
      }
    },
    [isFirebaseAdmin]
  );

  const deleteInquiry = useCallback(
    async (id: string) => {
      if (!isFirebaseAdmin || !auth.currentUser) {
        throw new Error(
          `Google Admin sign-in (${BOOTSTRAP_ADMIN_EMAIL}) is required to delete inquiries.`
        );
      }

      try {
        const idToken = await auth.currentUser.getIdToken();
        const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || 'Could not delete inquiry.');
        }
        setInquiries((prev) => prev.filter((inq) => inq.id !== id));
      } catch {
        try {
          await deleteDoc(doc(db, 'inquiries', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `inquiries/${id}`);
        }
      }
    },
    [isFirebaseAdmin]
  );

  const isAdminAuthenticated = isFirebaseAdmin || Boolean(demoToken);
  const storageMode = isFirebaseAdmin ? 'firestore' : 'preview-local';

  const value: CollegeContextValue = {
    settings,
    notices,
    programs,
    fees,
    faculty,
    gallery,
    results,
    inquiries,
    loading,
    settingsReady,
    settingsUpdatedAt,
    firestoreConnected,
    firestoreHasData,
    firebaseUser,
    authReady,
    isFirebaseAdmin,
    googleAuthLoading,
    authError,
    clearAuthError,
    demoToken,
    demoUsername,
    isAdminAuthenticated,
    storageMode,
    signInWithGoogle,
    signOutAdmin,
    loginDemoAdmin,
    getAdminBearerToken,
    seedSampleDataToFirestore,
    refreshSettings,
    saveSettings,
    saveHeroBanner,
    upsertNotice,
    deleteNotice,
    upsertProgram,
    deleteProgram,
    upsertFee,
    deleteFee,
    upsertFaculty,
    deleteFaculty,
    upsertGalleryItem,
    deleteGalleryItem,
    upsertResult,
    deleteResult,
    inquiriesLoading,
    inquiriesError,
    refreshInquiries,
    submitInquiry,
    toggleInquiryStatus,
    deleteInquiry,
  };

  return (
    <CollegeContext.Provider value={value}>{children}</CollegeContext.Provider>
  );
};

export function useCollege() {
  const ctx = useContext(CollegeContext);
  if (!ctx) throw new Error('useCollege must be used within CollegeProvider');
  return ctx;
}
