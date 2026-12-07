# Life Reset 2027 — Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: Every user document and subcollection document lives under `/users/{userId}/...` and requires `request.auth != null`, `request.auth.token.email_verified == true`, `request.auth.uid == userId`, and `ownerId == request.auth.uid`.
2. **Deny-by-Default**: Top-level catch-all `match /{document=**} { allow read, write: if false; }` blocks all unspecified collections and operations (including `/test/connection` probe).
3. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` can never change on update. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **No Shadow Fields**: Create enforces `hasAll(...) && hasOnly(...)`; update enforces `affectedKeys().hasOnly(...)` inside action branches wrapped by `isValid[Entity](incoming())`.
5. **Bounded Sizes & ID Hardening**: All single-document operations validate `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). Every string has an explicit `.size()` bound; every array has an explicit `.size() <= MAX` bound and element-type check when non-empty.
6. **Zero Blanket Reads / Query Enforcer**: Every `allow list` verifies `isOwner(userId) && resource.data.ownerId == request.auth.uid`, forcing clients to scope queries by `ownerId`.
7. **PII & Menstrual/Journal Privacy**: No public profiles exist; menstrual records and notes enforce `privateOnly == true` and owner-only read/write.
8. **Immutable Audit Trail**: `backupRecords` are append-only (`allow update: if false;`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Account Read**: User B attempts `get` on `/users/{userA}/menstrualCycles/cycle-1`.
2. **Cross-Account List Scraping**: User B attempts `list` on `/users/{userA}/notes` without matching `ownerId`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/{uid}/tasks/task-1`.
4. **Identity Spoofing on Create**: User A writes `/users/{userA}/tasks/task-1` with `{ ownerId: "userB", ... }`.
5. **Shadow / Ghost Field Injection**: User A updates `/users/{userA}` adding `{ isAdmin: true, role: "superuser" }`.
6. **Immutable Field Tampering**: User A updates `/users/{userA}/tasks/task-1` changing `createdAt` or `ownerId`.
7. **Client Timestamp Forgery**: User A creates `/users/{userA}/sleepLogs/log-1` with a backdated `createdAt` instead of `serverTimestamp()`.
8. **Resource Poisoning via Oversized ID**: User A creates `/users/{userA}/notes/<200-char-id-with-slashes>`.
9. **Resource Poisoning via Oversized String**: User A creates `/users/{userA}/notes/note-1` with `content` of 20,000 characters (> 5,000 max).
10. **Unbounded Array Injection**: User A creates `/users/{userA}/menstrualCycles/c1` with 50 symptoms (> 20 max) or invalid type `[123]`.
11. **Value Poisoning on Allowed Key**: User A updates `tasks/task-1` setting `status: "hacked_status"` (invalid enum).
12. **Audit Log Tampering**: User A attempts to `update` an existing `/users/{userA}/backupRecords/b1` document.
