# Security Specification — Maktabat El-Gamal ERP

## 1. Data Invariants
1. Every document under `/stores/{storeId}/...` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == storeId` and `incoming().ownerId == storeId`.
2. No `CustomerTransaction` may exist without a valid `customerId` that exists in `/stores/{storeId}/customers/{customerId}` (`existsAfter`).
3. No `SupplierTransaction` may exist without a valid `supplierId` that exists in `/stores/{storeId}/suppliers/{supplierId}` (`existsAfter`).
4. `createdAt` and `ownerId` are immutable once created and `createdAt` must equal `request.time` on creation.
5. Every document ID must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
6. Every string field is strictly bounded in length and every numeric field has strict type and lower-bound checks.
7. Unlisted fields ("shadow fields") are blocked on create via `keys().hasOnly(...)` and on update via `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Cross-tenant read/list on `/stores/otherUser/customers` when signed in as `userA`.
2. Unauthenticated write to `/stores/userA/sales/s1`.
3. Unverified email write (`email_verified == false`) to `/stores/userA/sales/s1`.
4. Spoofed `ownerId` (`ownerId: "otherUser"`) inside `/stores/userA/sales/s1`.
5. Shadow field injection (`isAdmin: true` or `extraField: "x"`) on `create`.
6. Client-forged `createdAt` timestamp (not equal to `request.time`).
7. Oversized `itemName` (> 200 chars) on `/stores/userA/sales/s1`.
8. Invalid `paymentType` (`"تحويل"`) outside `['نقداً', 'آجل']`.
9. Orphaned `CustomerTransaction` referencing non-existent `customerId`.
10. Orphaned `SupplierTransaction` referencing non-existent `supplierId`.
11. Mutating immutable `ownerId` or `createdAt` during `update`.
12. Oversized or malformed document ID (`invalid/id` or 200+ chars).
