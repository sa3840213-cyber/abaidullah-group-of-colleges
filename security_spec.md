# Security Specification — AbaidUllah Group of Colleges

## 1. Data Invariants
1. All public catalog collections (`settings`, `notices`, `programs`, `fees`, `faculty`, `gallery`, `results`) are publicly readable (`get`, `list`) so visitors can browse the college website, and strictly writable only by verified admins (`isAdmin()`).
2. `inquiries` contains visitor PII (`studentName`, `fatherName`, `phone`, `email`, `message`). Public visitors may only `create` an inquiry with `status == 'unread'`, server-validated `createdAt == request.time`, and strict field type/length constraints. Reading, listing, updating (`status`), or deleting `inquiries` is strictly restricted to `isAdmin()`.
3. Document IDs on all single-document operations must pass `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars).
4. All strings enforce `.size()` bounds; all lists enforce `.size() <= MAX` bounds; all timestamps enforce `request.time`.
5. No shadow/ghost fields allowed (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/settings/college` updating `phone`.
2. Signed-in non-admin user (`email_verified: true`, not `sa3840213@gmail.com` or in `/admins`) creating a notice in `/notices/n1`.
3. Admin email spoofing (`email: "sa3840213@gmail.com"`, `email_verified: false`) writing to `/programs/p1`.
4. Unauthenticated `get` or `list` on `/inquiries` attempting to scrape student PII.
5. Signed-in non-admin user reading `/inquiries/inq1`.
6. Public visitor submitting `/inquiries/inq2` with `status: "read"` instead of `"unread"`.
7. Public visitor submitting `/inquiries/inq3` with a forged past `createdAt` timestamp instead of `request.time`.
8. Public visitor submitting `/inquiries/inq4` with an extra shadow field `isAdmin: true`.
9. Oversized document ID (`> 128` chars or containing invalid characters) on `/notices/{id}`.
10. Oversized string payload (`> 4000` chars) on `/notices/n2` `content`.
11. Unbounded `facilities` array (`> 10` items) in `/settings/college`.
12. Non-admin updating `/admins/{uid}` to escalate privileges to `role: "admin"`.
