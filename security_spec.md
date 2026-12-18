# Security Specification & Dirty Dozen Threat Model (G-TEPAT SK KEPAWA)

## 1. Data Invariants
1. **Verified Identity Required**: Every read or write operation requires `request.auth != null && request.auth.token.email_verified == true`.
2. **Ownership & Anti-Spoofing**: A teacher creating an `attendance/{recordId}` record MUST set `uid == request.auth.uid`, `id == recordId`, and server timestamps `createdAt == request.time && updatedAt == request.time`.
3. **PII Isolation (`users/{userId}`)**: Email addresses and staff numbers in `users/{userId}` are readable only by the document owner (`userId == request.auth.uid`) or a verified administrator (`isAdmin()`).
4. **No Privilege Escalation**: Regular users registering or updating their own `users/{userId}` document are restricted to `role == 'guru'` and cannot modify `role`, `uid`, or `createdAt` or write to `/admins/{uid}`.
5. **Bounded Queries & Payloads**: Every string field enforces strict `.size()` limits matching `firebase-blueprint.json`, IDs enforce `^[a-zA-Z0-9_\-]+$`, and `allow list` queries strictly evaluate `resource.data.uid == request.auth.uid || isAdmin()`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Read/Write**: `getDoc(doc(db, 'attendance', 'rec_1'))` with `auth == null` -> Rejected by global auth gate.
2. **Unverified Email Spoof**: Signed-in user with `email == 'uwaisarkhan26@gmail.com'` and `email_verified == false` -> Rejected by `isEmailVerified()` check inside `isBootstrappedAdmin()` and write gates.
3. **UID Spoofing on Create**: Teacher A creates `/attendance/rec_2` with `uid: 'teacher_B_uid'` -> Rejected by `incoming().uid == request.auth.uid`.
4. **Document ID / Field ID Mismatch**: Create `/attendance/rec_2` with `{ id: 'rec_999', ... }` -> Rejected by `incoming().id == recordId`.
5. **Oversized ID Poisoning**: Create `/attendance/${'a'.repeat(500)}` -> Rejected by `isValidId(recordId)` (`size() <= 128` + regex).
6. **Shadow / Ghost Field Injection**: Create `/attendance/rec_3` including extra field `{ isVerified: true }` -> Rejected by `keys().hasOnly(...)`.
7. **Self-Assigned Admin Escalation**: Teacher registers `/users/${uid}` with `{ role: 'admin' }` -> Rejected unless `isAdmin()` or `role == 'guru'`.
8. **Role Escalation Update**: Teacher updates `/users/${uid}` changing `{ role: 'admin' }` -> Rejected by `affectedKeys().hasOnly(['nama', 'updatedAt'])` and immutable `role`.
9. **Client Timestamp Forgery**: Create `/attendance/rec_4` with client `Date` or `1999-01-01` for `createdAt` instead of `request.time` -> Rejected by `incoming().createdAt == request.time`.
10. **Immutable Field Overwrite on Update**: Teacher updates `/attendance/rec_4` changing `kelas` or `status` from `'LEWAT'` to `'TEPAT MASA'` -> Rejected by Tier-2 `affectedKeys().hasOnly(['catatan', 'updatedAt'])`.
11. **PII Blanket Read / Scrape**: Teacher A attempts `getDoc(doc(db, 'users', 'teacher_B_uid'))` or `getDocs(collection(db, 'users'))` -> Rejected by owner/admin PII isolation.
12. **Unscoped Attendance List Scrape**: Regular teacher executes `getDocs(collection(db, 'attendance'))` without `.where('uid', '==', auth.uid)` -> Rejected by `allow list: if isVerifiedUser() && (isAdmin() || resource.data.uid == request.auth.uid)`.
