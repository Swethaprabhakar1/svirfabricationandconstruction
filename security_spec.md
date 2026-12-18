# SVIR FABRICATION — Firestore Security Specification

## 1. Data Invariants

1. **PII Isolation (`/enquiries/{enquiryId}`)**: Enquiries contain customer names and mobile numbers. Unauthenticated callers and regular signed-in users cannot `get`, `list`, `update`, or `delete` enquiries. Only verified administrators may read or manage them.
2. **Public Write-Only Lead Capture**: `create` on `/enquiries/{enquiryId}` requires all 13 exact keys (no extra keys), `referenceId == enquiryId`, `status == 'new'`, `adminNotes == ''`, optional `email` (empty string or valid format), string length bounds matching `firebase-blueprint.json`, and server timestamps (`request.time`).
3. **Immutable Customer Fields**: On `update`, only `status`, `adminNotes`, and `updatedAt` may change; `referenceId`, `createdAt`, and customer contact details remain immutable.
4. **Public Non-PII Project Photo Overrides (`/projectOverrides/{projectId}`)**: Contains only display image paths (`project-01` to `project-09`). Public `get` and bounded `list` (`limit <= 20`) are allowed; `create`, `update`, and `delete` require a verified admin and strict URL scheme validation (`https://` or `/projects/<filename>` without `..`).
5. **Verified Admin Identity**: Email-based admin access mandates `request.auth.token.email_verified == true`.
6. **No Self-Assigned Roles (`/admins/{adminId}`)**: Self-read only; all `list`, `create`, `update`, and `delete` operations are denied.

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads (in `firestore.rules.test.ts`) must return `PERMISSION_DENIED`:
1. Shadow field injection (`isVerified: true`) on enquiry create.
2. Status tampering (`status: "quoted"`) on enquiry create.
3. Admin notes injection on enquiry create.
4. Client timestamp forgery (`createdAt` != `request.time`).
5. Document ID mismatch (`enquiryId != referenceId`).
6. Oversized description (`> 2000` chars).
7. Invalid `emailProvider` value (`"custom"`).
8. Malicious `javascript:` URL in `/projectOverrides/project-01`.
9. Path traversal (`/projects/../secret.jpg`) in `/projectOverrides/project-01`.
10. Anonymous or unverified-admin PII read on `/enquiries`.
11. Immutable field mutation (`phone`) on enquiry update.
12. Non-admin privilege escalation on `/admins/{uid}` or `/projectOverrides/project-01`.
