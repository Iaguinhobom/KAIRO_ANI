# KAIRO Security Specification (Firestore Rules)

## 1. Data Invariants
1. **Default-Deny Baseline:** Every unspecified Firestore path denies all reads and writes.
2. **Strict Tenant Isolation:** Every document under `/users/{uid}`, `/users/{uid}/library/{entryId}`, and `/users/{uid}/lists/{listId}` is readable and writable **only** by the authenticated owner (`request.auth.uid == uid`).
3. **Verified Identity for Writes:** All create/update/delete operations require `request.auth.token.email_verified == true`.
4. **No Shadow Fields:** Create operations require `keys().hasAll(...)` and `keys().hasOnly(...)`. Update operations enforce `affectedKeys().hasOnly(...)`.
5. **Immutable Ownership & Timestamps:** `ownerUid` and `createdAt` can never change after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
6. **Bounded Payloads:** All strings and arrays enforce strict upper bounds (`notes <= 2000`, `preferredGenres <= 12`, `genres <= 12`, `itemUids <= 200`, IDs `<= 128` matching `^[a-zA-Z0-9_\-]+$`).
7. **Secure List Queries:** `allow list` explicitly verifies `resource.data.ownerUid == request.auth.uid`.
8. **Parent Existence Check:** Creating a `library` entry or `lists` item verifies `existsAfter(/databases/$(database)/documents/users/$(uid))`.

## 2. Adversarial Payloads
Cross-user reads/writes, owner spoofing, unverified-email writes, shadow-field injection, forged timestamps, immutable field mutations, ID poisoning, oversized payloads, unbounded arrays, and blanket cross-user list queries must all be denied.

## 3. Manual Verification
The local workspace does not include the Firebase Emulator. Review the rules in the Firebase Console before public launch.
