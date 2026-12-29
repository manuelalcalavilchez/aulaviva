import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  query,
  where,
  limit,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SyllabusProgress, ThemeColor } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface RemoteSyllabusDoc {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  subject: string;
  level: string;
  themeColor: ThemeColor;
  rawMarkdown: string;
  sourceFileName: string;
  blocksCount: number;
  createdAt?: Timestamp | number;
  updatedAt?: Timestamp | number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const clampStr = (val: string, max: number) => val.trim().slice(0, max);

export function sanitizeDocId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned && VALID_ID_RE.test(cleaned) ? cleaned : `temario-${Date.now()}`;
}

export async function fetchUserSyllabi(uid: string): Promise<RemoteSyllabusDoc[]> {
  const path = 'syllabi';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RemoteSyllabusDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserSyllabus(
  uid: string,
  payload: Omit<RemoteSyllabusDoc, 'ownerId' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const safeId = sanitizeDocId(payload.id);
  const path = `syllabi/${safeId}`;
  const ref = doc(db, 'syllabi', safeId);

  const sanitizedBase = {
    id: safeId,
    ownerId: uid,
    title: clampStr(payload.title || 'Nuevo temario', 120),
    subtitle: clampStr(payload.subtitle || '', 240),
    subject: clampStr(payload.subject || 'General', 60),
    level: clampStr(payload.level || 'Personalizado', 60),
    themeColor: (['cobalt', 'emerald', 'amber', 'sky', 'slate'].includes(payload.themeColor)
      ? payload.themeColor
      : 'cobalt') as ThemeColor,
    rawMarkdown: payload.rawMarkdown.slice(0, 45000),
    sourceFileName: clampStr(payload.sourceFileName || '', 160),
    blocksCount: Math.max(0, Math.min(100, Math.round(payload.blocksCount))),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        ...sanitizedBase,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          title: sanitizedBase.title,
          subtitle: sanitizedBase.subtitle,
          subject: sanitizedBase.subject,
          level: sanitizedBase.level,
          themeColor: sanitizedBase.themeColor,
          rawMarkdown: sanitizedBase.rawMarkdown,
          sourceFileName: sanitizedBase.sourceFileName,
          blocksCount: sanitizedBase.blocksCount,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteUserSyllabus(syllabusId: string): Promise<void> {
  const safeId = sanitizeDocId(syllabusId);
  const path = `syllabi/${safeId}`;
  try {
    await deleteDoc(doc(db, 'syllabi', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllUserProgress(uid: string): Promise<Record<string, SyllabusProgress>> {
  const path = `users/${uid}/progress`;
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const out: Record<string, SyllabusProgress> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      out[d.id] = {
        syllabusId: d.id,
        completedBlocks: Array.isArray(data.completedBlocks) ? data.completedBlocks : [],
        checkedPlanSteps: Array.isArray(data.checkedPlanSteps) ? data.checkedPlanSteps : [],
        checkedHomework: Array.isArray(data.checkedHomework) ? data.checkedHomework : [],
        checkedTips: Array.isArray(data.checkedTips) ? data.checkedTips : [],
        quizBestScore: typeof data.quizBestScore === 'number' ? data.quizBestScore : 0,
        quizAttempts: typeof data.quizAttempts === 'number' ? data.quizAttempts : 0,
        streakBest: typeof data.streakBest === 'number' ? data.streakBest : 0,
        xp: typeof data.xp === 'number' ? data.xp : 0,
        updatedAt: Date.now(),
      };
    });
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserProgress(
  uid: string,
  progress: SyllabusProgress
): Promise<void> {
  const safeId = sanitizeDocId(progress.syllabusId);
  const path = `users/${uid}/progress/${safeId}`;
  const ref = doc(db, 'users', uid, 'progress', safeId);

  const boundedArr = (arr: string[]) =>
    arr
      .filter((s) => typeof s === 'string' && s.length <= 128)
      .slice(0, 100);

  try {
    await setDoc(ref, {
      userId: uid,
      syllabusId: safeId,
      completedBlocks: boundedArr(progress.completedBlocks),
      checkedPlanSteps: boundedArr(progress.checkedPlanSteps),
      checkedHomework: boundedArr(progress.checkedHomework),
      checkedTips: boundedArr(progress.checkedTips),
      quizBestScore: Math.max(0, Math.min(10000, Math.round(progress.quizBestScore))),
      quizAttempts: Math.max(0, Math.min(100000, Math.round(progress.quizAttempts))),
      streakBest: Math.max(0, Math.min(10000, Math.round(progress.streakBest))),
      xp: Math.max(0, Math.min(1000000, Math.round(progress.xp))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
