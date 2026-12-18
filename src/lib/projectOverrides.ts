import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { isSafeProjectImageUrl } from './enquirySchema';
import { OperationType, db, handleFirestoreError } from './firebase';

export interface ProjectPhotoOverride {
  projectId: string;
  imageUrl: string;
  usePlaceholder: boolean;
}

export async function fetchProjectOverrides(): Promise<
  Record<string, ProjectPhotoOverride>
> {
  const path = 'projectOverrides';
  try {
    const q = query(collection(db, path), limit(20));
    const snapshot = await getDocs(q);
    const map: Record<string, ProjectPhotoOverride> = {};
    for (const snap of snapshot.docs) {
      const data = snap.data();
      const imageUrl = typeof data.imageUrl === 'string' ? data.imageUrl.trim() : '';
      if (!isSafeProjectImageUrl(imageUrl)) continue;
      map[snap.id] = {
        projectId: snap.id,
        imageUrl,
        usePlaceholder: Boolean(data.usePlaceholder),
      };
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProjectOverride(
  projectId: string,
  imageUrl: string,
  usePlaceholder: boolean,
): Promise<void> {
  const trimmed = imageUrl.trim();
  if (!isSafeProjectImageUrl(trimmed)) {
    throw new Error('Please enter a valid https:// URL or /projects/ filename.');
  }
  const path = `projectOverrides/${projectId}`;
  try {
    await setDoc(doc(db, 'projectOverrides', projectId), {
      projectId,
      imageUrl: trimmed,
      usePlaceholder: Boolean(usePlaceholder),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearProjectOverride(projectId: string): Promise<void> {
  const path = `projectOverrides/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projectOverrides', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
