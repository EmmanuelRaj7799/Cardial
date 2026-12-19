# Security Specification — Celebration of God's Grace

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every path not explicitly matched is denied for both reads and writes.
2. **Blessing Moderation Integrity**: Public guests may submit blessings to `/blessings/{blessingId}` ONLY with `approved == false` and server timestamp `createdAt == request.time`. Unapproved blessings are never publicly readable or listable.
3. **Admin-Only Moderation**: Only verified admins (`request.auth.token.email_verified == true` and either bootstrapped host email `emmanuelrajgosala@gmail.com` or an existing `/admins/{uid}` document) may list unapproved blessings, toggle `approved`, or delete blessings.
4. **RSVP Privacy**: Guest RSVP submissions contain personal attendance details and are strictly create-only for guests; `get`, `list`, `update`, and `delete` are restricted strictly to verified admins.
5. **Path & Field Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` chars. All string fields enforce `size()` min/max bounds matching `firebase-blueprint.json`, and `hasAll` + `hasOnly` block shadow fields.
6. **Immutability**: `createdAt`, `guestName`, and `message` on blessings cannot be altered during moderation updates (`affectedKeys().hasOnly(['approved'])`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Public guest creating a blessing with `approved: true` (auto-approval bypass).
2. Public guest creating a blessing with shadow field `isAdmin: true`.
3. Public guest creating a blessing with forged client timestamp `createdAt: "2020-01-01T00:00:00Z"`.
4. Public guest creating a blessing with 1000-char `message` (exceeds 600 limit).
5. Public guest creating a blessing with document ID containing spaces or > 128 chars.
6. Public guest attempting `list` on `/blessings` without `where('approved', '==', true)`.
7. Public guest attempting `get` on an unapproved blessing document.
8. Non-admin authenticated user with unverified email matching host email attempting to approve a blessing.
9. Admin attempting to update `message` or `createdAt` during blessing approval.
10. Public guest attempting `list` or `get` on `/rsvps`.
11. Public guest submitting an RSVP with `attendanceStatus: "maybe"` or `attendeesCount: 500`.
12. Any client attempting to write to `/admins/{uid}` or any unmatched collection.
