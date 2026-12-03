# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default Deny**: No path outside explicit match blocks may be read or written (`match /{document=**} { allow read, write: if false; }`).
2. **Privilege & Role Escalation Prevention**: New member registrations on `/members/{memberId}` and `/memberAuth/{authKey}` MUST have `role == 'Üye'` and `status == 'Onay Bekliyor'` unless written by a verified Admin (`isAdmin()`).
3. **No Plaintext Passwords**: `/members` and `/memberAuth` never accept a `password` key; only `passwordHash` (64-char hex) and `authKey` (64-char hex) are permitted.
4. **PII Isolation**: `/members`, `/orders`, `/jobApplications`, `/contactMessages`, `/aidRequests`, `/volunteers`, `/reports`, and `/scheduledNotifications` forbid `get` and `list` to non-admins.
5. **Credential-Keyed Vault**: `/memberAuth/{authKey}` forbids `list` to non-admins (`allow list: if isAdmin()`), and restricts `get` to valid 64-char hex keys (`^[a-f0-9]{64}$`) so PII is only reachable by the holder of the exact `(phone, password)` digest or an Admin.
6. **Moderation Gate**: Community-submitted `announcements`, `posts`, `galleryPhotos`, and `lugatEntries` MUST have `approvalStatus == 'pending'` (and `published == false` for announcements) when created by non-admins.
7. **Path ID & Size Hardening**: Every document ID is checked against `^[a-zA-Z0-9_\-]+$` (`<= 128` chars) or `^[a-f0-9]{64}$`, and every string and array has explicit upper size bounds.
8. **Temporal Integrity**: Creation timestamps (`serverCreatedAt`) on `/members`, `/memberAuth`, `/memberPhones` MUST equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All MUST fail with PERMISSION_DENIED)

1. **Role Escalation on Registration (`/members/mem-evil-1`)**:
   `{ "id": "mem-evil-1", "fullName": "Attacker", "phone": "05001112233", "passwordHash": "<64hex>", "authKey": "<64hex>", "phoneKey": "<64hex>", "neighborhood": "Test", "role": "Yönetici", "status": "Aktif", "joinedDate": "2026-12-03", "serverCreatedAt": "SERVER_TIMESTAMP" }` -> Denied (`role != 'Üye'` / `status != 'Onay Bekliyor'`).
2. **Pre-Approved Registration (`/members/mem-evil-2`)**:
   Same payload with `"role": "Üye"`, `"status": "Onaylandı"` -> Denied (`status != 'Onay Bekliyor'`).
3. **Shadow / Ghost Field Injection (`/members/mem-evil-3`)**:
   Valid member create + extra `"isAdmin": true` ghost field -> Denied by `hasOnly(...)`.
4. **Plaintext Password Storage (`/members/mem-evil-4`)**:
   Valid member create + `"password": "123456"` -> Denied by `hasOnly(...)`.
5. **Unauthenticated PII Read (`list /members`)**:
   Non-admin calling `getDocs(collection(db, 'members'))` -> Denied (`isAdmin()` false).
6. **Unauthenticated MemberAuth Enumeration (`list /memberAuth`)**:
   Non-admin calling `getDocs(collection(db, 'memberAuth'))` -> Denied (`isAdmin()` false).
7. **Unverified Admin Email Spoof (`request.auth.token.email == 'serafettindoantoplanti@gmail.com'`, `email_verified: false`)**:
   Attempt to list `/members` or update `/announcements` -> Denied (`email_verified == true` required).
8. **Client-Forged Timestamp (`/members/mem-evil-5`)**:
   `"serverCreatedAt": "2020-01-01T00:00:00Z"` -> Denied (`serverCreatedAt == request.time`).
9. **ID Poisoning (`/announcements/<1500-char-id>`)**:
   Document ID exceeding 128 chars or containing invalid characters (`$`, `/`, `.`) -> Denied by `isValidId()`.
10. **Auto-Approved Community Post (`/posts/post-evil-1`)**:
    Non-admin creating post with `"approvalStatus": "approved"` -> Denied (`approvalStatus == 'pending'`).
11. **Post Ownership/Content Tampering on Like (`/posts/post-1`)**:
    Non-admin updating `content` or `approvalStatus` along with `likes` -> Denied by `affectedKeys().hasOnly(['likes', 'comments'])`.
12. **Self-Promotion in MemberAuth Update (`/memberAuth/<64hex>`)**:
    Updating `status: 'Aktif'` or `role: 'Yönetici'` in `memberAuth` -> Denied by `affectedKeys().hasOnly([...])`.
