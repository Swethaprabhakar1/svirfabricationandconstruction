import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  ENQUIRY_LIMITS,
  type EnquiryFormValues,
  type EnquiryStatus,
} from './enquirySchema';
import { OperationType, db, handleFirestoreError } from './firebase';

export type EmailProviderName = 'resend' | 'formspree' | 'formsubmit' | 'none';

export interface EnquiryRecord {
  referenceId: string;
  fullName: string;
  phone: string;
  email: string;
  projectLocation: string;
  serviceRequired: string;
  projectDescription: string;
  status: EnquiryStatus;
  emailDelivered: boolean;
  emailProvider: EmailProviderName;
  adminNotes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ServerEnquiryResponse {
  ok: boolean;
  referenceId: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface SaveEnquiryInput {
  referenceId: string;
  values: EnquiryFormValues;
}

function clampString(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

export async function saveEnquiryToFirestore(input: SaveEnquiryInput): Promise<void> {
  const path = `enquiries/${input.referenceId}`;
  const payload = {
    referenceId: clampString(input.referenceId, 64),
    fullName: clampString(input.values.fullName, ENQUIRY_LIMITS.fullNameMax),
    phone: clampString(input.values.phone, ENQUIRY_LIMITS.phoneMax),
    email: '',
    projectLocation: clampString(
      input.values.projectLocation,
      ENQUIRY_LIMITS.projectLocationMax,
    ),
    serviceRequired: clampString(
      input.values.serviceRequired,
      ENQUIRY_LIMITS.serviceRequiredMax,
    ),
    projectDescription: clampString(
      input.values.projectDescription,
      ENQUIRY_LIMITS.projectDescriptionMax,
    ),
    status: 'new' as const,
    emailDelivered: false,
    emailProvider: 'none' as const,
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'enquiries', payload.referenceId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchEnquiries(pageSize = 50): Promise<EnquiryRecord[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(pageSize));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((snap) => {
      const data = snap.data();
      return {
        referenceId: String(data.referenceId || snap.id),
        fullName: String(data.fullName || ''),
        phone: String(data.phone || ''),
        email: String(data.email || ''),
        projectLocation: String(data.projectLocation || ''),
        serviceRequired: String(data.serviceRequired || ''),
        projectDescription: String(data.projectDescription || ''),
        status: (data.status as EnquiryStatus) || 'new',
        emailDelivered: Boolean(data.emailDelivered),
        emailProvider: (data.emailProvider as EmailProviderName) || 'none',
        adminNotes: String(data.adminNotes || ''),
        createdAt: (data.createdAt as Timestamp | null) ?? null,
        updatedAt: (data.updatedAt as Timestamp | null) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatus(
  referenceId: string,
  status: EnquiryStatus,
  adminNotes: string,
): Promise<void> {
  const path = `enquiries/${referenceId}`;
  try {
    await updateDoc(doc(db, 'enquiries', referenceId), {
      status,
      adminNotes: clampString(adminNotes, ENQUIRY_LIMITS.adminNotesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
