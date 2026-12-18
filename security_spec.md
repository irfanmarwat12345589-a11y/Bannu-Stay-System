# Bannu Stay Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity & Role Integrity**: A user document in `/users/{userId}` can only be created by the authenticated verified user (`request.auth.uid == userId`) with `role == 'customer'`, `approvedHotelIds == []`, and `accountStatus == 'active'`. Only verified administrators may elevate roles, assign `approvedHotelIds`, or suspend accounts.
2. **PII Isolation**: User profiles (`/users/{userId}`), booking requests (`/bookings/{bookingId}`), owner applications (`/ownerApplications/{applicationId}`), and notifications (`/notifications/{notificationId}`) contain PII (`email`, `phone`, `customerPhone`) and are never publicly readable or queryable by non-owners.
3. **Hotel Publication Gate**: Visitors and unauthenticated users may only read `/hotels/{hotelId}` documents where `status == 'published'`. Assigned hotel owners may read/update only hotels in their `approvedHotelIds`, and cannot alter `status`, `verificationStatus`, `ownerIds`, or `lastVerifiedAt`.
4. **Booking State Machine & Atomic Inventory**: Bookings are created exclusively with `status == 'pending'` by the authenticated customer (`customerId == request.auth.uid`) referencing an active room type and published hotel. Only an assigned hotel owner or administrator can transition `pending -> confirmed | rejected` or `confirmed -> completed`. Customers may only transition `pending | confirmed -> cancelled`. Terminal states (`rejected`, `cancelled`, `completed`) cannot be transitioned by non-admins.
5. **Verified-Stay Reviews**: A review in `/reviews/{reviewId}` can only be created with `status == 'pending'` when the referenced `bookingId` exists, belongs to `request.auth.uid`, and has `status == 'completed'`. Only administrators can approve, hide, or delete reviews.
6. **Immutable Audit Trail**: `/activityLogs/{logId}` entries cannot be updated or deleted once created, and can only be read by administrators.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Self-Role Escalation on Registration**: `POST /users/{uid}` with `{ role: 'admin', approvedHotelIds: ['h1'] }`.
2. **Role Mutation on Profile Update**: `PATCH /users/{uid}` by customer changing `{ role: 'owner' }` or `{ accountStatus: 'active' }`.
3. **Ghost Field Injection ("Shadow Update")**: `PATCH /users/{uid}` with `{ fullName: 'Ali', isVerified: true }`.
4. **Cross-Customer Booking Read**: Customer A attempting `GET /bookings/{customerB_bookingId}` or `LIST /bookings` without `where('customerId', '==', uidA)`.
5. **Unverified Email Spoof**: Request with `request.auth.token.email == 'irfanmarwat12345589@gmail.com'` and `email_verified == false`.
6. **Customer Confirming Own Booking**: Customer updating `/bookings/{id}` to `{ status: 'confirmed' }`.
7. **Owner Managing Unassigned Hotel**: Owner of Hotel A attempting `UPDATE /hotels/{hotelB_id}` or `CREATE /roomTypes` with `hotelId: hotelB_id`.
8. **Owner Self-Publishing / Self-Verifying**: Owner of Hotel A updating `/hotels/{hotelA_id}` with `{ status: 'published', verificationStatus: 'verified' }`.
9. **Owner Approving Own Application**: Applicant updating `/ownerApplications/{appId}` with `{ status: 'approved' }`.
10. **Fake Review Without Completed Stay**: Customer creating `/reviews/{id}` referencing a `pending` or another user's booking, or setting `{ status: 'approved' }` directly.
11. **Oversized ID / Payload Exhaustion**: Writing to `/hotels/{1500_char_id}` or setting `name` > 120 chars.
12. **Audit Log Tampering**: Non-admin attempting `LIST /activityLogs` or anyone attempting `UPDATE` / `DELETE /activityLogs/{id}`.
