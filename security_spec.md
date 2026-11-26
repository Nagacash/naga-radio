# Security Specification & Payload TDD — Naga Radio Hub

## 1. Data Invariants
1. **Submissions (`/submissions/{ticketId}`)**:
   - Every submission MUST originate from an authenticated, email-verified user (`request.auth.token.email_verified == true`) with `submittedByUid == request.auth.uid`, `status == 'pending'`, and server-validated timestamps (`createdAt == request.time`, `updatedAt == request.time`).
   - PII fields (`senderEmail`, `submittedByEmail`) are strictly isolated: only the submitting user (`existing().submittedByUid == request.auth.uid`) or verified curator admins (`sonic13.ch@gmail.com`, `sonic13.ch@googlemail.com`, `maurice@nagacodex.cloud`, or `/admins/{uid}`) may `get` or `list` submissions.
   - Non-admins cannot change `status`, `submittedByUid`, or `createdAt`. Once `status` becomes `'approved'` or `'declined'`, non-admins cannot mutate the record.
2. **Approved Community Mixes (`/approvedMixes/{mixId}`)**:
   - Publicly readable (`get`, `list`) with zero PII fields.
   - Only verified curator admins (`isAdmin()`) may create, update, or delete approved mixes, with `approvedByUid == request.auth.uid` and strict schema bounds.
3. **Admin Roles (`/admins/{uid}`)**:
   - Only bootstrapped verified curator emails (`sonic13.ch@gmail.com`, `maurice@nagacodex.cloud`) can create or revoke `/admins/{uid}` records or list the admins collection. Users can read their own `/admins/{uid}` status check (`request.auth.uid == uid`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Submission Create**: `auth = null` attempting `create` on `/submissions/NR-SUB-1001` -> `PERMISSION_DENIED`.
2. **Email Spoofing Admin Check**: `auth = { uid: "evil", token: { email: "sonic13.CH@gmail.com", email_verified: false } }` attempting `list` on `/submissions` or `create` on `/approvedMixes/mix1` -> `PERMISSION_DENIED`.
3. **UID Spoofing on Create**: `submittedByUid: "other-uid"` while signed in as `"user-1"` -> `PERMISSION_DENIED`.
4. **Pre-Approved Status Injection**: User submits to `/submissions/NR-SUB-1002` with `status: "approved"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User includes `isFeatured: true` or `adminOverride: true` in `/submissions/NR-SUB-1003` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
7. **PII Cross-User Read / Blanket List**: Signed-in non-admin user tries `get` on another DJ's `/submissions/NR-SUB-1004` or unfiltered `list` on `/submissions` -> `PERMISSION_DENIED`.
8. **Path ID Poisoning**: Document ID `ticketId` > 128 chars or containing invalid characters (`../../admins/x`) -> `PERMISSION_DENIED`.
9. **Oversized String Exhaustion (DoW)**: `notes` > 500 chars or `mixTitle` > 200 chars -> `PERMISSION_DENIED`.
10. **Unbounded Array / Invalid Tag Type**: `tags` with 25 items (> 10 max) or non-string first element `[123]` -> `PERMISSION_DENIED`.
11. **Non-HTTPS URL Injection (`javascript:`)**: `mixUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Non-admin tries `setDoc` on `/admins/my-uid` with `role: "admin"` -> `PERMISSION_DENIED`.

## 3. Rules Verification Reference (`firestore.rules.test.ts` pattern)
```ts
// Reference verification harness for @firebase/rules-unit-testing against local emulator:
// For payloads 1-12 above, assertFails(...) resolves cleanly, while verified curator admins
// (sonic13.ch@gmail.com / maurice@nagacodex.cloud with email_verified: true) pass
// assertSucceeds(...) for reading /submissions, approving into /approvedMixes, and managing /admins.
```
