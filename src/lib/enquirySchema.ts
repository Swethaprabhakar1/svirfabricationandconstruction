import { z } from 'zod';

/**
 * Synchronized verbatim with `firebase-blueprint.json` and `firestore.rules`.
 */
export const ENQUIRY_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  phoneMin: 10,
  phoneMax: 20,
  projectLocationMin: 2,
  projectLocationMax: 160,
  serviceRequiredMin: 2,
  serviceRequiredMax: 120,
  projectDescriptionMin: 10,
  projectDescriptionMax: 2000,
  adminNotesMax: 1000,
} as const;

export const ENQUIRY_STATUSES = ['new', 'contacted', 'quoted', 'closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const PHONE_REGEX = /^[+]?[0-9\s\-()]{10,20}$/;

export function hasValidPhoneDigits(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export const enquiryFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(ENQUIRY_LIMITS.fullNameMin, 'Please enter your name.')
    .max(ENQUIRY_LIMITS.fullNameMax, 'Name is too long.'),
  phone: z
    .string()
    .trim()
    .min(ENQUIRY_LIMITS.phoneMin, 'Please enter a valid mobile number.')
    .max(ENQUIRY_LIMITS.phoneMax, 'Mobile number is too long.')
    .regex(PHONE_REGEX, 'Use only digits, spaces, +, -, or parentheses.')
    .refine(hasValidPhoneDigits, 'Please enter a valid 10 to 15 digit mobile number.'),
  projectLocation: z
    .string()
    .trim()
    .min(ENQUIRY_LIMITS.projectLocationMin, 'Please enter your location.')
    .max(ENQUIRY_LIMITS.projectLocationMax, 'Location is too long.'),
  serviceRequired: z
    .string()
    .trim()
    .min(ENQUIRY_LIMITS.serviceRequiredMin, 'Please select a service.')
    .max(ENQUIRY_LIMITS.serviceRequiredMax, 'Selected service is too long.'),
  projectDescription: z
    .string()
    .trim()
    .min(
      ENQUIRY_LIMITS.projectDescriptionMin,
      'Please tell us a little about your project (at least 10 characters).',
    )
    .max(
      ENQUIRY_LIMITS.projectDescriptionMax,
      `Project details must be ${ENQUIRY_LIMITS.projectDescriptionMax} characters or fewer.`,
    ),
});

export type EnquiryFormValues = z.infer<typeof enquiryFormSchema>;

export function generateReferenceId(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const randomBytes = new Uint8Array(4);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < randomBytes.length; i += 1) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(randomBytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `SVIR-${datePart}-${hex}`;
}

/**
 * Validates admin-supplied replacement project photo URLs.
 * Allows empty string (use default), `/projects/<filename>`, or `https://...` URLs.
 */
export function isSafeProjectImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  if (/^\/projects\/[a-zA-Z0-9._-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
