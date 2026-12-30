# MN TV Firestore Security Specification

## 1. Data Invariants
1. **Strict Account Ownership**: Every document under `/users/{userId}` and its subcollections (`/profiles/{profileId}`, `/customRows/{rowId}`) belongs exclusively to `request.auth.uid == userId`, with `ownerId == request.auth.uid` enforced on every write and immutable after creation.
2. **Verified Identity**: All authenticated writes require `request.auth.token.email_verified == true`.
3. **Parent Existence (Master Gate)**: Subcollection documents (`profiles`, `customRows`) can only be created or accessed when the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
4. **Strict Key & Type Enforcement**: No shadow/ghost fields are allowed (`keys().hasAll(...) && keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update), every string/array/map has explicit size bounds, and every timestamp matches `request.time`.
5. **Path ID Hardening**: All `{userId}`, `{profileId}`, and `{rowId}` parameters on single-doc operations match `^[a-zA-Z0-9_-]+$` and length `<= 128`.
6. **No Blanket List Access**: Collection listing is restricted to `resource.data.ownerId == request.auth.uid` inside the owner's own path.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-Tenant Read**: User B attempts `get` on `/users/userA`. Must be `PERMISSION_DENIED`.
2. **Identity Spoofing on Create**: User A creates `/users/userA` with `ownerId: "userB"`. Must be `PERMISSION_DENIED`.
3. **Ghost / Shadow Field Injection**: User A creates `/users/userA` with extra field `isAdmin: true`. Must be `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` writes `/users/userA`. Must be `PERMISSION_DENIED`.
5. **ID Poisoning**: User A writes `/users/userA/profiles/../../admin$bad`. Must be `PERMISSION_DENIED`.
6. **Unbounded Array Exhaustion**: User A writes `pinnedAppIds` with 15 entries (`> 12`). Must be `PERMISSION_DENIED`.
7. **Invalid Enum Injection**: User A updates `launcherStyle` to `"HackedTheme"`. Must be `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: User A updates `createdAt` or `ownerId` on `/users/userA`. Must be `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: User A creates a profile with `createdAt` set to a client-chosen past date instead of `request.time`. Must be `PERMISSION_DENIED`.
10. **Orphaned Subcollection Write**: User A creates `/users/userA/profiles/main` before parent `/users/userA` exists. Must be `PERMISSION_DENIED`.
11. **Value Poisoning on Allowed Update Key**: User A updates `name` on a profile with a 500-character string or boolean. Must be `PERMISSION_DENIED`.
12. **Cross-Tenant Collection List**: User B attempts `list` on `/users/userA/profiles`. Must be `PERMISSION_DENIED`.
