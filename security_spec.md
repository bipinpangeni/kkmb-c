# Security Specification: AetherStay Firestore

## Data Invariants
1. **User Integrity**: A user can only create their own profile. Roles can only be 'guest' or 'host' during self-registration.
2. **Property Ownership**: Only the creator of a property can modify its core details.
3. **Booking Validity**: A booking cannot be created without a valid reference to an existing property.
4. **Temporal Integrity**: All state changes must be unidirectional where applicable (e.g., pending -> confirmed).

## The "Dirty Dozen" Payloads (Deny Cases)
1. **Identity Spoofing**: Attempt to create a user profile with `userId` A while authenticated as user B.
2. **Role Escalation**: Attempt to set `role: 'admin'` during self-registration.
3. **Property Hijack**: Attempt to update a property's `owner_id` to a different user.
4. **Approval Bypass**: Attempt to set a property `status: 'approved'` without admin credentials.
5. **Ghost Field Injection**: Attempt to add `isVetted: true` to a property document.
6. **Price Tampering**: Attempt to set `price_per_night: -100`.
7. **Orphan Booking**: Attempt to create a booking for a `propertyId` that does not exist.
8. **PII Leakage**: Attempt to read the phone number of a user from the `/users` collection as a different authenticated guest.
9. **Status Backsliding**: Attempt to move a booking from `confirmed` back to `pending`.
10. **ID Poisoning**: Attempt to use `.../properties/VERY_LONG_ID_INJECTION_ATTEMPT` with 1MB of text.
11. **Shadow Join**: Attempt to modify a booking you don't own (neither guest nor host).
12. **Self-Admin Grant**: Attempt to write to the `/admins` collection.

## Test Runner (TDD Plan)
- Verify `isOwner(userId)` blocks cross-user profile creation.
- Verify `affectedKeys().hasOnly(['status'])` prevents hosts from changing the `guestId` in a booking.
- Verify `exists()` check in booking creation prevents orphaned records.
