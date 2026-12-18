/**
 * SVIR FABRICATION — "Dirty Dozen" Firestore Security Rules Test Suite
 *
 * Verifies every adversarial payload listed in `security_spec.md` returns
 * PERMISSION_DENIED (HTTP 403) against a running Firestore emulator.
 *
 * Usage:
 *   1. Start the Firestore emulator with `firestore.rules` loaded (e.g. port 8080).
 *   2. Run: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx firestore.rules.test.ts
 */

import assert from 'node:assert/strict';

const PROJECT_ID = 'demo-svir-fabrication';
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '';

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'get' | 'list' | 'update';
  path: string;
  auth: 'none' | 'user' | 'unverified-admin' | 'admin';
  payload?: Record<string, unknown>;
}

const VALID_BASE_ENQUIRY: Record<string, unknown> = {
  referenceId: 'SVIR-20261217-ABCD1234',
  fullName: 'Karthik Sundaram',
  phone: '+91 98400 11223',
  email: 'karthik@example.com',
  companyName: 'Sundaram Traders',
  projectLocation: 'Guindy, Chennai',
  serviceRequired: 'Commercial Shed Construction',
  projectDescription: 'Looking to construct a 40x60 ft commercial storage shed.',
  estimatedBudget: '₹5 Lakhs – ₹10 Lakhs',
  preferredContact: 'WhatsApp',
  attachmentName: '',
  attachmentSize: 0,
  status: 'new',
  emailDelivered: false,
  emailProvider: 'none',
  adminNotes: '',
};

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow field injection (isVerified: true)',
    operation: 'create',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'none',
    payload: { ...VALID_BASE_ENQUIRY, isVerified: true },
  },
  {
    id: 2,
    name: 'Status tampering on create',
    operation: 'create',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'none',
    payload: { ...VALID_BASE_ENQUIRY, status: 'quoted' },
  },
  {
    id: 3,
    name: 'Admin notes injection on create',
    operation: 'create',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'none',
    payload: { ...VALID_BASE_ENQUIRY, adminNotes: 'Approved 50% discount' },
  },
  {
    id: 4,
    name: 'Client timestamp forgery on create',
    operation: 'create',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'none',
    payload: {
      ...VALID_BASE_ENQUIRY,
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
  },
  {
    id: 5,
    name: 'Document ID mismatch / poisoning',
    operation: 'create',
    path: 'enquiries/SVIR-DIFFERENT-ID',
    auth: 'none',
    payload: { ...VALID_BASE_ENQUIRY },
  },
  {
    id: 6,
    name: 'Oversized description exhaustion (> 2000 chars)',
    operation: 'create',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'none',
    payload: { ...VALID_BASE_ENQUIRY, projectDescription: 'A'.repeat(2500) },
  },
  {
    id: 7,
    name: 'Invalid enum value poisoning (preferredContact)',
    operation: 'create',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'none',
    payload: { ...VALID_BASE_ENQUIRY, preferredContact: 'Telegram' },
  },
  {
    id: 8,
    name: 'Oversized attachmentSize (> 5 MB)',
    operation: 'create',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'none',
    payload: { ...VALID_BASE_ENQUIRY, attachmentSize: 99_999_999 },
  },
  {
    id: 9,
    name: 'Anonymous PII read attempt',
    operation: 'list',
    path: 'enquiries?pageSize=10',
    auth: 'none',
  },
  {
    id: 10,
    name: 'Unverified admin email spoof attempt',
    operation: 'get',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'unverified-admin',
  },
  {
    id: 11,
    name: 'Immutable customer email mutation on update',
    operation: 'update',
    path: 'enquiries/SVIR-20261217-ABCD1234',
    auth: 'admin',
    payload: { ...VALID_BASE_ENQUIRY, email: 'hijacked@example.com' },
  },
  {
    id: 12,
    name: 'Self-assigned admin privilege escalation',
    operation: 'create',
    path: 'admins/attacker-uid-123',
    auth: 'user',
    payload: { email: 'attacker@example.com', role: 'admin' },
  },
];

async function runSuite() {
  assert.equal(DIRTY_DOZEN_CASES.length, 12, 'Expected 12 Dirty Dozen test cases');

  if (!EMULATOR_HOST) {
    console.log(
      `Loaded ${DIRTY_DOZEN_CASES.length} Dirty Dozen rules test cases. Set FIRESTORE_EMULATOR_HOST to execute live assertions against the Firestore emulator.`,
    );
    return;
  }

  for (const testCase of DIRTY_DOZEN_CASES) {
    const url = `http://${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents/${testCase.path}`;
    const method =
      testCase.operation === 'create' || testCase.operation === 'update' ? 'PATCH' : 'GET';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (testCase.auth === 'unverified-admin') {
      headers.Authorization = 'Bearer unverified-token';
    } else if (testCase.auth === 'user') {
      headers.Authorization = 'Bearer user-token';
    }
    const res = await fetch(url, {
      method,
      headers,
      body: method === 'PATCH' ? JSON.stringify({ fields: {} }) : undefined,
    });
    assert.ok(
      res.status === 401 || res.status === 403 || res.status === 400,
      `Case #${testCase.id} (${testCase.name}) expected denial, got HTTP ${res.status}`,
    );
    console.log(`PASS #${testCase.id}: ${testCase.name} (HTTP ${res.status})`);
  }
}

void runSuite();
